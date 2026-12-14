import { describe, expect, it } from 'vitest';
import type {
  ClassId,
  GameHomeworkId,
  GameId,
  GamePlayId,
  SchoolId,
  StudentId,
  UserId,
} from '../shared/ids.ts';
import { valueOf } from '../test-support.ts';
import { createGamePlay, type GamePlay } from './game-play.ts';
import {
  closeHomework,
  createGameHomework,
  homeworkProgress,
  homeworkState,
  maxHomeworkDays,
  mostMissedItems,
  reopenHomework,
  type GameHomework,
} from './game-homework.ts';

const day = 24 * 60 * 60 * 1000;
const assignedAt = new Date('2026-12-14T15:00:00Z');
const dueAt = new Date('2026-12-18T19:00:00Z');

const homework: GameHomework = valueOf(
  createGameHomework({
    id: 'hw-1' as GameHomeworkId,
    schoolId: 's' as SchoolId,
    gameId: 'g' as GameId,
    classId: 'c' as ClassId,
    teacherId: 't' as UserId,
    assignedAt,
    dueAt,
  }),
);

let next = 0;
const play = (
  student: string,
  at: Date,
  score: number,
  missed: readonly number[] | null = [],
): GamePlay =>
  valueOf(
    createGamePlay({
      id: `p${String((next += 1))}` as GamePlayId,
      schoolId: 's' as SchoolId,
      gameId: 'g' as GameId,
      classId: 'c' as ClassId,
      studentId: student as StudentId,
      mode: 'quiz',
      seed: 1,
      score,
      total: 4,
      durationMs: 1000,
      playedAt: at,
      missed,
    }),
  );

const ana = 'ana' as StudentId;
const ben = 'ben' as StudentId;
const cara = 'cara' as StudentId;

describe('creating homework', () => {
  it('needs a due date after it is assigned, and not more than a year away', () => {
    const base = { ...homework, closedAt: undefined };
    expect(createGameHomework({ ...base, dueAt: assignedAt })).toEqual({
      ok: false,
      error: { field: 'dueAt', code: 'out_of_range' },
    });
    const tooFar = new Date(assignedAt.getTime() + (maxHomeworkDays + 1) * day);
    expect(createGameHomework({ ...base, dueAt: tooFar }).ok).toBe(false);
    expect(homework.closedAt).toBeNull();
  });
});

describe('homework state', () => {
  it('is open until it is due, then late, and closed once the teacher closes it', () => {
    expect(homeworkState(homework, new Date('2026-12-15T00:00:00Z'))).toBe('open');
    expect(homeworkState(homework, new Date('2026-12-19T00:00:00Z'))).toBe('late');
    const closed = closeHomework(homework, new Date('2026-12-16T00:00:00Z'));
    expect(homeworkState(closed, new Date('2026-12-16T01:00:00Z'))).toBe('closed');
    expect(homeworkState(reopenHomework(closed), new Date('2026-12-16T01:00:00Z'))).toBe('open');
  });

  it('closing twice keeps the first time it was closed', () => {
    const first = closeHomework(homework, new Date('2026-12-16T00:00:00Z'));
    expect(closeHomework(first, new Date('2026-12-17T00:00:00Z')).closedAt).toEqual(first.closedAt);
  });
});

describe('homework progress', () => {
  it('says who is done, late or not started, with tries and best score, in roster order', () => {
    const plays = [
      play('ana', new Date('2026-12-15T10:00:00Z'), 2),
      play('ana', new Date('2026-12-16T10:00:00Z'), 4),
      play('ben', new Date('2026-12-19T10:00:00Z'), 3),
    ];
    expect(homeworkProgress(homework, [ana, ben, cara], plays)).toEqual([
      {
        studentId: ana,
        status: 'done',
        attempts: 2,
        bestPercent: 100,
        firstPlayedAt: new Date('2026-12-15T10:00:00Z'),
      },
      {
        studentId: ben,
        status: 'late',
        attempts: 1,
        bestPercent: 75,
        firstPlayedAt: new Date('2026-12-19T10:00:00Z'),
      },
      {
        studentId: cara,
        status: 'not_started',
        attempts: 0,
        bestPercent: null,
        firstPlayedAt: null,
      },
    ]);
  });

  it('counts only plays from when it was assigned until it was closed', () => {
    const closed = closeHomework(homework, new Date('2026-12-17T00:00:00Z'));
    const plays = [
      play('ana', new Date(assignedAt.getTime() - day), 4),
      play('ben', new Date('2026-12-17T10:00:00Z'), 4),
    ];
    const rows = homeworkProgress(closed, [ana, ben], plays);
    expect(rows.map((row) => row.status)).toEqual(['not_started', 'not_started']);
  });
});

describe('most missed items', () => {
  it('counts each student’s first try in the homework, most missed first, without names', () => {
    const plays = [
      play('ana', new Date('2026-12-15T10:00:00Z'), 2, [1, 3]),
      play('ana', new Date('2026-12-15T11:00:00Z'), 4, []),
      play('ben', new Date('2026-12-15T12:00:00Z'), 3, [3]),
      play('cara', new Date('2026-12-15T13:00:00Z'), 3, null),
    ];
    expect(mostMissedItems(homework, plays)).toEqual([
      { item: 3, students: 2 },
      { item: 1, students: 1 },
    ]);
  });
});
