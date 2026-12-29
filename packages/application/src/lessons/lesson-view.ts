import {
  ok,
  slideResults,
  type LessonParticipantId,
  type LessonSessionId,
  type LessonStatus,
  type PresentationTheme,
  type ResponseAnswer,
  type Result,
  type Slide,
  type SlideResults,
} from '@thp/domain';
import type {
  LessonParticipantRepository,
  LessonResponseRepository,
  LessonSessionRepository,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import type { LessonActor } from './lesson-tickets.ts';

/** A lesson as one screen shows it: the teacher's big screen or a student's device. */
export interface LessonView {
  readonly role: 'host' | 'student';
  readonly sessionId: LessonSessionId;
  readonly title: string;
  readonly theme: PresentationTheme;
  readonly language: string | null;
  readonly status: LessonStatus;
  /** Only on the teacher's screen: what students type to join. */
  readonly pin: string | null;
  readonly current: number;
  readonly slideCount: number;
  /** On a student's device, a quick check's answer is left out until results are shown. */
  readonly slide: Slide;
  readonly locked: boolean;
  readonly showResults: boolean;
  readonly showNames: boolean;
  readonly joined: number;
  /** How many answered the slide on screen. */
  readonly answered: number;
  /** Who joined, by first name: only on the teacher's screen, and only with names turned on. */
  readonly people: readonly { readonly id: LessonParticipantId; readonly name: string }[] | null;
  /**
   * The slide's results without hidden answers: always on the teacher's screen (shown on it only
   * when turned on), and on students' devices only once the teacher shows them.
   */
  readonly results: SlideResults | null;
  /** A student's own answer to the slide on screen. */
  readonly yourAnswer: ResponseAnswer | null;
}

/** The slide without its right answer, for students before results are shown. */
export function slideForPlayer(slide: Slide): Slide {
  const activity = slide.activity;
  if (activity?.kind !== 'quick_check') return slide;
  return {
    ...slide,
    activity: { kind: 'poll', prompt: activity.prompt, options: activity.options },
  };
}

/** The lesson as the actor's screen shows it right now. */
export class GetLessonView {
  constructor(
    private readonly deps: {
      readonly lessonSessions: LessonSessionRepository;
      readonly lessonParticipants: LessonParticipantRepository;
      readonly lessonResponses: LessonResponseRepository;
    },
  ) {}

  async execute(input: { readonly actor: LessonActor }): Promise<Result<LessonView, UseCaseError>> {
    const { actor } = input;
    const session = await this.deps.lessonSessions.findById(actor.schoolId, actor.sessionId);
    if (session === null) return fail('not_found');
    const slide = session.slides[session.current];
    if (slide === undefined) return fail('not_found');
    const joined = (
      await this.deps.lessonParticipants.listBySession(session.schoolId, session.id)
    ).filter((p) => p.removedAt === null);
    const responses = (
      await this.deps.lessonResponses.listBySession(session.schoolId, session.id)
    ).filter((r) => r.slide === session.current);
    const isHost = actor.role === 'lesson_host';
    const results =
      slide.activity !== null && (isHost || session.showResults)
        ? slideResults(slide.activity, responses)
        : null;
    const yours =
      actor.role === 'lesson_student'
        ? (responses.find((r) => r.participantId === actor.participantId)?.answer ?? null)
        : null;
    return ok({
      role: isHost ? 'host' : 'student',
      sessionId: session.id,
      title: session.title,
      theme: session.theme,
      language: session.language,
      status: session.status,
      pin: isHost ? session.pin : null,
      current: session.current,
      slideCount: session.slides.length,
      slide: isHost || session.showResults ? slide : slideForPlayer(slide),
      locked: session.locked,
      showResults: session.showResults,
      showNames: session.showNames,
      joined: joined.length,
      answered: responses.length,
      people:
        isHost && session.showNames ? joined.map((p) => ({ id: p.id, name: p.firstName })) : null,
      results,
      yourAnswer: yours,
    });
  }
}
