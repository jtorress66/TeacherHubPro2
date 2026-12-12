import { liveSessionLifetimeMs } from '../live/live-session.ts';
import {
  maxSlides,
  presentationThemes,
  type PresentationTheme,
  type Slide,
} from '../presentations/presentation.ts';
import type { SlideActivity } from '../presentations/slide-activity.ts';
import type { ClassId, LessonSessionId, PresentationId, SchoolId, UserId } from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import {
  guardTransition,
  type InvalidTransition,
  type TransitionTable,
} from '../shared/state-machine.ts';
import { invalid, requiredText, type ValidationError } from '../shared/validation.ts';

export type LessonStatus = 'lobby' | 'live' | 'ended';
type LessonAction = 'start' | 'control' | 'names' | 'end';

const transitions: TransitionTable<LessonStatus, LessonAction> = {
  start: ['lobby'],
  control: ['live'],
  names: ['lobby', 'live'],
  end: ['lobby', 'live'],
};

export type LessonTransitionError = InvalidTransition<LessonStatus, LessonAction>;

/**
 * A presentation shown live to a class: students join with a PIN and answer each activity slide
 * on their own devices. The slides are copied when it starts, so editing the presentation later
 * never changes what was asked.
 */
export interface LessonSession {
  readonly id: LessonSessionId;
  readonly schoolId: SchoolId;
  readonly teacherId: UserId;
  /** The presentation it came from; null once that is deleted. */
  readonly presentationId: PresentationId | null;
  readonly classId: ClassId;
  readonly title: string;
  readonly theme: PresentationTheme;
  /** The slides' language, when AI wrote them in another one than the page's. */
  readonly language: string | null;
  readonly slides: readonly Slide[];
  readonly pin: string;
  readonly status: LessonStatus;
  /** The slide on screen. */
  readonly current: number;
  /** Answers to the slide on screen are closed. */
  readonly locked: boolean;
  /** The slide's results are on the big screen and students' devices. */
  readonly showResults: boolean;
  /** Students' names are on the big screen (off by default). */
  readonly showNames: boolean;
  readonly createdAt: Date;
  readonly endedAt: Date | null;
}

export type LessonSessionInput = Omit<
  LessonSession,
  'status' | 'current' | 'locked' | 'showResults' | 'showNames' | 'endedAt'
>;

export function createLessonSession(
  input: LessonSessionInput,
): Result<LessonSession, ValidationError> {
  if (!/^\d{6}$/u.test(input.pin)) return invalid('pin', 'invalid_format');
  if (input.slides.length < 1 || input.slides.length > maxSlides)
    return invalid('slides', 'out_of_range');
  if (!presentationThemes.includes(input.theme)) return invalid('theme', 'not_allowed');
  const title = requiredText('title', input.title);
  if (!title.ok) return title;
  return ok({
    ...input,
    title: title.value,
    status: 'lobby',
    current: 0,
    locked: false,
    showResults: false,
    showNames: false,
    endedAt: null,
  });
}

type Changed = Result<LessonSession, LessonTransitionError | ValidationError>;

const when = (session: LessonSession, action: LessonAction, change: () => Changed): Changed => {
  const allowed = guardTransition(transitions, session.status, action);
  return allowed.ok ? change() : allowed;
};

export const startLesson = (session: LessonSession): Changed =>
  when(session, 'start', () => ok({ ...session, status: 'live' }));

/** Shows another slide; its answers open and its results start hidden. */
export const goToSlide = (session: LessonSession, slide: number): Changed =>
  when(session, 'control', () =>
    Number.isInteger(slide) && slide >= 0 && slide < session.slides.length
      ? ok({ ...session, current: slide, locked: false, showResults: false })
      : invalid('slide', 'out_of_range'),
  );

export const setLessonLock = (session: LessonSession, locked: boolean): Changed =>
  when(session, 'control', () => ok({ ...session, locked }));

export const setLessonResults = (session: LessonSession, showResults: boolean): Changed =>
  when(session, 'control', () => ok({ ...session, showResults }));

export const setLessonNames = (session: LessonSession, showNames: boolean): Changed =>
  when(session, 'names', () => ok({ ...session, showNames }));

export const endLesson = (session: LessonSession, now: Date): Changed =>
  when(session, 'end', () => ok({ ...session, status: 'ended', endedAt: now }));

/** The activity on a slide, or null for a plain slide or one that does not exist. */
export const slideActivity = (session: LessonSession, slide: number): SlideActivity | null =>
  session.slides[slide]?.activity ?? null;

export const isLessonOpen = (session: LessonSession): boolean => session.status !== 'ended';

/** Open lessons close by themselves after as long as a live game. */
export const isStaleLesson = (session: LessonSession, now: Date): boolean =>
  isLessonOpen(session) && now.getTime() - session.createdAt.getTime() >= liveSessionLifetimeMs;
