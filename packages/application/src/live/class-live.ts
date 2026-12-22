import {
  isStaleLesson,
  isStaleLiveSession,
  ok,
  type LessonSession,
  type LiveSession,
  type Result,
  type Student,
} from '@thp/domain';
import type { GameRepository, LessonSessionRepository, LiveSessionRepository } from '@thp/ports';
import { openLink, type LinkDeps } from '../assignments/student-portal.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { takeLessonSeat, type LessonSeatDeps } from '../lessons/lesson-join.ts';
import { lessonStudentTicket } from '../lessons/lesson-tickets.ts';
import { takeSeat, type SeatDeps } from './live-join.ts';
import { playerTicket } from './live-tickets.ts';

// A student's own link already says who they are and which class they are in, so it can take them
// straight into what the class is doing live: no PIN to type and no name to pick.

interface FindDeps extends LinkDeps {
  readonly liveSessions: LiveSessionRepository;
  readonly lessonSessions: LessonSessionRepository;
}

type Live =
  | { readonly kind: 'game'; readonly session: LiveSession }
  | { readonly kind: 'lesson'; readonly session: LessonSession };

/** The student's class's open game or lesson, whichever started last; null when there is none. */
async function liveNow(deps: FindDeps, student: Student): Promise<Live | null> {
  const now = deps.clock.now();
  const { schoolId, classId } = student;
  const game = (await deps.liveSessions.listOpenByClass(schoolId, classId)).find(
    (session) => !isStaleLiveSession(session, now),
  );
  const lesson = (await deps.lessonSessions.listOpenByClass(schoolId, classId)).find(
    (session) => !isStaleLesson(session, now),
  );
  if (lesson !== undefined && (game === undefined || lesson.createdAt > game.createdAt)) {
    return { kind: 'lesson', session: lesson };
  }
  return game === undefined ? null : { kind: 'game', session: game };
}

export interface ClassLive {
  readonly kind: Live['kind'];
  readonly title: string;
}

/** What the class of a student's link is doing live now, for the banner on their pages. */
export class FindClassLive {
  constructor(private readonly deps: FindDeps & { readonly games: GameRepository }) {}

  async execute(input: {
    readonly token: string;
  }): Promise<Result<ClassLive | null, UseCaseError>> {
    const holder = await openLink(this.deps, input.token);
    if (!holder.ok) return holder;
    const live = await liveNow(this.deps, holder.value.student);
    if (live === null) return ok(null);
    if (live.kind === 'lesson') return ok({ kind: live.kind, title: live.session.title });
    const game = await this.deps.games.findById(live.session.schoolId, live.session.gameId);
    return ok({ kind: live.kind, title: game?.title ?? '' });
  }
}

export interface ClassLiveJoin {
  readonly kind: Live['kind'];
  /** Lets this device connect to the realtime server. */
  readonly ticket: string;
}

/** Joins it as the student whose link it is, or takes their own seat again. */
export class JoinClassLive {
  constructor(private readonly deps: FindDeps & SeatDeps & LessonSeatDeps) {}

  async execute(input: { readonly token: string }): Promise<Result<ClassLiveJoin, UseCaseError>> {
    const holder = await openLink(this.deps, input.token);
    if (!holder.ok) return holder;
    const { student } = holder.value;
    const live = await liveNow(this.deps, student);
    if (live === null) return fail('not_found');
    const now = this.deps.clock.now();
    if (live.kind === 'lesson') {
      const seat = await takeLessonSeat(this.deps, live.session, student.id, { ownLink: true });
      if (!seat.ok) return seat;
      const ticket = lessonStudentTicket(this.deps.ticketSigner, seat.value.participant, now);
      return ok({ kind: live.kind, ticket });
    }
    const seat = await takeSeat(this.deps, live.session, student.id, { ownLink: true });
    if (!seat.ok) return seat;
    const ticket = playerTicket(this.deps.ticketSigner, seat.value.player, now);
    return ok({ kind: live.kind, ticket });
  }
}
