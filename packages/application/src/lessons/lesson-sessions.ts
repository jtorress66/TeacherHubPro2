import {
  createLessonSession,
  isAdminOf,
  ok,
  slideResults,
  type ClassId,
  type LessonParticipantId,
  type LessonSession,
  type LessonSessionId,
  type PresentationId,
  type ResponseAnswer,
  type Result,
  type Slide,
  type SlideActivity,
  type SlideResults,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  IdGenerator,
  LessonParticipantRepository,
  LessonResponseRepository,
  LessonSessionRepository,
  PresentationRepository,
  TicketSigner,
} from '@thp/ports';
import { findOwned } from '../assistant/owned.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { freePin, type PinDeps } from '../live/free-pin.ts';
import { lessonHostTicket } from './lesson-tickets.ts';

export interface LessonSessionRef {
  readonly actor: User;
  readonly sessionId: LessonSessionId;
}

/** A lesson in the actor's school that they run, or that their school's admin may manage. */
export async function findOwnLessonSession(
  lessons: LessonSessionRepository,
  { actor, sessionId }: LessonSessionRef,
): Promise<Result<LessonSession, UseCaseError>> {
  const session = await lessons.findById(actor.schoolId, sessionId);
  if (session === null) return fail('not_found');
  return session.teacherId === actor.id || isAdminOf(actor, session.schoolId)
    ? ok(session)
    : fail('forbidden');
}

/**
 * Shows one of the teacher's presentations live to a class they manage. Its slides are copied,
 * so later edits never change what this lesson asked.
 */
export class StartLessonSession {
  constructor(
    private readonly deps: PinDeps & {
      readonly presentations: PresentationRepository;
      readonly classes: ClassRepository;
      readonly lessonSessions: LessonSessionRepository;
      readonly clock: Clock;
      readonly ids: IdGenerator;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly presentationId: PresentationId;
    readonly classId: ClassId;
  }): Promise<Result<LessonSession, UseCaseError>> {
    const presentation = await findOwned(
      this.deps.presentations,
      input.actor,
      input.presentationId,
    );
    if (!presentation.ok) return presentation;
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const pin = await freePin(this.deps);
    if (pin === null) return fail('storage_unavailable');
    const deck = presentation.value;
    const session = createLessonSession({
      id: this.deps.ids.next() as LessonSessionId,
      schoolId: input.actor.schoolId,
      teacherId: input.actor.id,
      presentationId: deck.id,
      classId: cls.value.id,
      title: deck.name,
      theme: deck.theme,
      language: deck.language,
      slides: deck.slides,
      pin,
      createdAt: this.deps.clock.now(),
    });
    if (!session.ok) return session;
    await this.deps.lessonSessions.save(session.value);
    return session;
  }
}

export interface LessonHost {
  readonly session: LessonSession;
  /** Lets the host screen connect to the realtime server. */
  readonly ticket: string;
}

/** The host screen's start: the lesson and a fresh host ticket. */
export class OpenLessonHost {
  constructor(
    private readonly deps: {
      readonly lessonSessions: LessonSessionRepository;
      readonly ticketSigner: TicketSigner;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: LessonSessionRef): Promise<Result<LessonHost, UseCaseError>> {
    const session = await findOwnLessonSession(this.deps.lessonSessions, input);
    if (!session.ok) return session;
    return ok({
      session: session.value,
      ticket: lessonHostTicket(
        this.deps.ticketSigner,
        session.value,
        input.actor.id,
        this.deps.clock.now(),
      ),
    });
  }
}

/** A presentation's live lessons, newest first; another teacher's presentation shows none. */
export class ListLessonSessions {
  constructor(
    private readonly deps: {
      readonly presentations: PresentationRepository;
      readonly lessonSessions: LessonSessionRepository;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly presentationId: PresentationId;
  }): Promise<Result<readonly LessonSession[], UseCaseError>> {
    const presentation = await findOwned(
      this.deps.presentations,
      input.actor,
      input.presentationId,
    );
    if (!presentation.ok) return presentation;
    return ok(
      await this.deps.lessonSessions.listByPresentation(input.actor.schoolId, input.presentationId),
    );
  }
}

interface LessonDataDeps {
  readonly lessonSessions: LessonSessionRepository;
  readonly lessonParticipants: LessonParticipantRepository;
  readonly lessonResponses: LessonResponseRepository;
}

/** Deletes the lesson with who joined and every answer. */
export class DeleteLessonSession {
  constructor(private readonly deps: LessonDataDeps) {}

  async execute(input: LessonSessionRef): Promise<Result<true, UseCaseError>> {
    const session = await findOwnLessonSession(this.deps.lessonSessions, input);
    if (!session.ok) return session;
    const { schoolId, id } = session.value;
    await this.deps.lessonResponses.deleteBySession(schoolId, id);
    await this.deps.lessonParticipants.deleteBySession(schoolId, id);
    await this.deps.lessonSessions.delete(schoolId, id);
    return ok(true);
  }
}

export interface LessonSlideResults {
  readonly index: number;
  readonly slide: Slide;
  readonly activity: SlideActivity;
  /** Everything, hidden answers included and marked. */
  readonly results: SlideResults;
  /** Each student's answer, for the teacher's eyes only. */
  readonly answers: readonly {
    readonly participantId: LessonParticipantId;
    readonly name: string;
    readonly answer: ResponseAnswer;
    readonly hidden: boolean;
  }[];
}

export interface LessonResults {
  readonly session: LessonSession;
  readonly participants: readonly { readonly id: LessonParticipantId; readonly name: string }[];
  readonly slides: readonly LessonSlideResults[];
}

/**
 * The teacher's own page of a lesson's answers, slide by slide, with names. Practice to see what
 * the class understood: never a grade.
 */
export class GetLessonResults {
  constructor(private readonly deps: LessonDataDeps) {}

  async execute(input: LessonSessionRef): Promise<Result<LessonResults, UseCaseError>> {
    const found = await findOwnLessonSession(this.deps.lessonSessions, input);
    if (!found.ok) return found;
    const session = found.value;
    const people = await this.deps.lessonParticipants.listBySession(session.schoolId, session.id);
    const responses = await this.deps.lessonResponses.listBySession(session.schoolId, session.id);
    const names = new Map(people.map((p) => [p.id, p.firstName]));
    const slides = session.slides.flatMap((slide, index): LessonSlideResults[] => {
      if (slide.activity === null) return [];
      const mine = responses.filter((r) => r.slide === index);
      return [
        {
          index,
          slide,
          activity: slide.activity,
          results: slideResults(slide.activity, mine, { withHidden: true }),
          answers: mine.map((r) => ({
            participantId: r.participantId,
            name: names.get(r.participantId) ?? '',
            answer: r.answer,
            hidden: r.hidden,
          })),
        },
      ];
    });
    return ok({
      session,
      participants: people.map((p) => ({ id: p.id, name: p.firstName })),
      slides,
    });
  }
}
