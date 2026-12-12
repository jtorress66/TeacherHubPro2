import {
  checkAnswer,
  endLesson,
  goToSlide,
  ok,
  removeParticipant,
  setLessonLock,
  setLessonNames,
  setLessonResults,
  slideActivity,
  startLesson,
  err,
  type LessonAnswerInput,
  type LessonParticipantId,
  type LessonResponse,
  type LessonSession,
  type LessonTransitionError,
  type Result,
  type ValidationError,
} from '@thp/domain';
import type {
  Clock,
  LessonParticipantRepository,
  LessonResponseRepository,
  LessonSessionRepository,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import type { LessonActor } from './lesson-tickets.ts';

// The commands the realtime server runs for a verified actor: the teacher runs the lesson,
// students only answer.

interface LessonDeps {
  readonly lessonSessions: LessonSessionRepository;
  readonly clock: Clock;
}

async function lessonOf(
  deps: LessonDeps,
  actor: LessonActor,
): Promise<Result<LessonSession, UseCaseError>> {
  const session = await deps.lessonSessions.findById(actor.schoolId, actor.sessionId);
  return session === null ? fail('not_found') : ok(session);
}

type Move = (
  session: LessonSession,
  now: Date,
) => Result<LessonSession, LessonTransitionError | ValidationError>;

/** A teacher's move: checked, applied and saved. Out of order, it changes nothing. */
async function hostMove(
  deps: LessonDeps,
  actor: LessonActor,
  move: Move,
): Promise<Result<LessonSession, UseCaseError>> {
  if (actor.role !== 'lesson_host') return fail('forbidden');
  const session = await lessonOf(deps, actor);
  if (!session.ok) return session;
  const moved = move(session.value, deps.clock.now());
  if (!moved.ok) {
    return moved.error.code === 'invalid_transition'
      ? err({ field: 'status', code: 'not_allowed' })
      : err(moved.error);
  }
  await deps.lessonSessions.save(moved.value);
  return moved;
}

interface Ref {
  readonly actor: LessonActor;
}
type Moved = Promise<Result<LessonSession, UseCaseError>>;

export class StartLesson {
  constructor(private readonly deps: LessonDeps) {}
  execute({ actor }: Ref): Moved {
    return hostMove(this.deps, actor, startLesson);
  }
}

export class GoToLessonSlide {
  constructor(private readonly deps: LessonDeps) {}
  execute({ actor, slide }: Ref & { readonly slide: number }): Moved {
    return hostMove(this.deps, actor, (session) => goToSlide(session, slide));
  }
}

/** Closes (or opens again) answers to the slide on screen. */
export class SetLessonLock {
  constructor(private readonly deps: LessonDeps) {}
  execute({ actor, locked }: Ref & { readonly locked: boolean }): Moved {
    return hostMove(this.deps, actor, (session) => setLessonLock(session, locked));
  }
}

/** Shows the slide's results on the big screen and students' devices, or hides them. */
export class SetLessonResults {
  constructor(private readonly deps: LessonDeps) {}
  execute({ actor, shown }: Ref & { readonly shown: boolean }): Moved {
    return hostMove(this.deps, actor, (session) => setLessonResults(session, shown));
  }
}

/** Shows students' first names on the big screen, or hides them (the default). */
export class SetLessonNames {
  constructor(private readonly deps: LessonDeps) {}
  execute({ actor, shown }: Ref & { readonly shown: boolean }): Moved {
    return hostMove(this.deps, actor, (session) => setLessonNames(session, shown));
  }
}

export class EndLesson {
  constructor(private readonly deps: LessonDeps) {}
  execute({ actor }: Ref): Moved {
    return hostMove(this.deps, actor, endLesson);
  }
}

export class RemoveLessonParticipant {
  constructor(
    private readonly deps: LessonDeps & {
      readonly lessonParticipants: LessonParticipantRepository;
    },
  ) {}

  async execute(
    input: Ref & { readonly participantId: LessonParticipantId },
  ): Promise<Result<true, UseCaseError>> {
    const { actor } = input;
    if (actor.role !== 'lesson_host') return fail('forbidden');
    const participant = await this.deps.lessonParticipants.findById(
      actor.schoolId,
      input.participantId,
    );
    if (participant?.sessionId !== actor.sessionId) return fail('not_found');
    await this.deps.lessonParticipants.save(removeParticipant(participant, this.deps.clock.now()));
    return ok(true);
  }
}

interface ResponseDeps extends LessonDeps {
  readonly lessonParticipants: LessonParticipantRepository;
  readonly lessonResponses: LessonResponseRepository;
}

/** Hides one answer from the big screen and students' devices (or shows it again). */
export class HideLessonResponse {
  constructor(private readonly deps: ResponseDeps) {}

  async execute(
    input: Ref & {
      readonly participantId: LessonParticipantId;
      readonly slide: number;
      readonly hidden: boolean;
    },
  ): Promise<Result<LessonResponse, UseCaseError>> {
    const { actor } = input;
    if (actor.role !== 'lesson_host') return fail('forbidden');
    const responses = await this.deps.lessonResponses.listBySession(
      actor.schoolId,
      actor.sessionId,
    );
    const found = responses.find(
      (r) => r.participantId === input.participantId && r.slide === input.slide,
    );
    if (found === undefined) return fail('not_found');
    const changed = { ...found, hidden: input.hidden };
    await this.deps.lessonResponses.save(changed);
    return ok(changed);
  }
}

/**
 * A student's answer to the slide on screen while answers are open. Answering again replaces
 * the earlier answer; one the teacher hid stays hidden.
 */
export class SubmitLessonResponse {
  constructor(private readonly deps: ResponseDeps) {}

  async execute(
    input: Ref & { readonly slide: number; readonly answer: LessonAnswerInput },
  ): Promise<Result<LessonResponse, UseCaseError>> {
    const { actor } = input;
    if (actor.role !== 'lesson_student') return fail('forbidden');
    const session = await lessonOf(this.deps, actor);
    if (!session.ok) return session;
    const { status, current, locked } = session.value;
    if (status !== 'live' || current !== input.slide || locked) {
      return err({ field: 'status', code: 'not_allowed' });
    }
    const activity = slideActivity(session.value, input.slide);
    if (activity === null) return err({ field: 'slide', code: 'not_allowed' });
    const answer = checkAnswer(activity, input.answer);
    if (!answer.ok) return answer;
    const earlier = (
      await this.deps.lessonResponses.listBySession(actor.schoolId, actor.sessionId)
    ).find((r) => r.participantId === actor.participantId && r.slide === input.slide);
    const response: LessonResponse = {
      schoolId: actor.schoolId,
      sessionId: actor.sessionId,
      participantId: actor.participantId,
      slide: input.slide,
      answer: answer.value,
      hidden: earlier?.hidden ?? false,
      answeredAt: this.deps.clock.now(),
    };
    await this.deps.lessonResponses.save(response);
    return ok(response);
  }
}
