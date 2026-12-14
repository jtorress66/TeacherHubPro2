import type {
  ClassId,
  GameHomeworkId,
  GameId,
  SchoolId,
  StudentId,
  UserId,
} from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, type ValidationError } from '../shared/validation.ts';
import { percentOf, type GamePlay } from './game-play.ts';

/**
 * A game a teacher set as homework for its class, due at a date and time. Students play it from
 * their link as often as they like; plays from when it is set until it is closed count for it.
 * Whether it counts as a grade is the game's own setting (off unless the teacher turns it on).
 */
export interface GameHomework {
  readonly id: GameHomeworkId;
  readonly schoolId: SchoolId;
  readonly gameId: GameId;
  readonly classId: ClassId;
  readonly teacherId: UserId;
  readonly assignedAt: Date;
  readonly dueAt: Date;
  /** When the teacher closed it; null while students can still play it for the homework. */
  readonly closedAt: Date | null;
}

export type GameHomeworkInput = Omit<GameHomework, 'closedAt'> & {
  readonly closedAt?: Date | null | undefined;
};

/** The longest a homework may run, in days. */
export const maxHomeworkDays = 365;

const dayMs = 24 * 60 * 60 * 1000;

export function createGameHomework(
  input: GameHomeworkInput,
): Result<GameHomework, ValidationError> {
  const runs = input.dueAt.getTime() - input.assignedAt.getTime();
  if (!(runs > 0) || runs > maxHomeworkDays * dayMs) return invalid('dueAt', 'out_of_range');
  return ok({ ...input, closedAt: input.closedAt ?? null });
}

/** Closes the homework (once: closing again keeps the first time). */
export const closeHomework = (homework: GameHomework, now: Date): GameHomework =>
  homework.closedAt === null ? { ...homework, closedAt: now } : homework;

export const reopenHomework = (homework: GameHomework): GameHomework => ({
  ...homework,
  closedAt: null,
});

/** Open until due, late after (still playable, marked late), closed once the teacher closes it. */
export type HomeworkState = 'open' | 'late' | 'closed';

export function homeworkState(homework: GameHomework, now: Date): HomeworkState {
  if (homework.closedAt !== null) return 'closed';
  return now.getTime() > homework.dueAt.getTime() ? 'late' : 'open';
}

/** Whether a play happened while the homework was set. */
const countsFor = (homework: GameHomework, play: GamePlay): boolean =>
  play.gameId === homework.gameId &&
  play.playedAt.getTime() >= homework.assignedAt.getTime() &&
  (homework.closedAt === null || play.playedAt.getTime() < homework.closedAt.getTime());

/** The homework's plays, oldest first. */
const playsFor = (homework: GameHomework, plays: readonly GamePlay[]): GamePlay[] =>
  plays
    .filter((play) => countsFor(homework, play))
    .sort((a, b) => a.playedAt.getTime() - b.playedAt.getTime());

export type HomeworkStatus = 'done' | 'late' | 'not_started';

export interface HomeworkStudentRow {
  readonly studentId: StudentId;
  /** Done on time, done after the due date, or not started. */
  readonly status: HomeworkStatus;
  readonly attempts: number;
  readonly bestPercent: number | null;
  readonly firstPlayedAt: Date | null;
}

/** Each roster student's homework, in roster order. */
export function homeworkProgress(
  homework: GameHomework,
  roster: readonly StudentId[],
  plays: readonly GamePlay[],
): HomeworkStudentRow[] {
  const counted = playsFor(homework, plays);
  return roster.map((studentId) => {
    const own = counted.filter((play) => play.studentId === studentId);
    const first = own[0];
    if (first === undefined) {
      return {
        studentId,
        status: 'not_started',
        attempts: 0,
        bestPercent: null,
        firstPlayedAt: null,
      };
    }
    const late = first.playedAt.getTime() > homework.dueAt.getTime();
    return {
      studentId,
      status: late ? 'late' : 'done',
      attempts: own.length,
      bestPercent: Math.max(...own.map(percentOf)),
      firstPlayedAt: first.playedAt,
    };
  });
}

export interface MissedItemCount {
  /** The game item, numbered as in the game. */
  readonly item: number;
  readonly students: number;
}

/**
 * The game items most students missed on their first try at the homework, most first; plays from
 * modes that cannot tell which item was missed are left out. Counts only, never names.
 */
export function mostMissedItems(
  homework: GameHomework,
  plays: readonly GamePlay[],
): MissedItemCount[] {
  const firstTries = new Map<StudentId, GamePlay>();
  for (const play of playsFor(homework, plays)) {
    if (!firstTries.has(play.studentId)) firstTries.set(play.studentId, play);
  }
  const counts = new Map<number, number>();
  for (const play of firstTries.values()) {
    for (const item of play.missed ?? []) counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  return [...counts]
    .map(([item, students]) => ({ item, students }))
    .sort((a, b) => b.students - a.students || a.item - b.item);
}
