import { describe, expect, it } from 'vitest';
import type {
  ClassId,
  GameId,
  LivePlayerId,
  LiveSessionId,
  SchoolId,
  StudentId,
  UserId,
} from '../shared/ids.ts';
import { errorOf, valueOf } from '../test-support.ts';
import { joinPlayer, type LiveAnswer, type LivePlayer } from './live-player.ts';
import { createLiveSession, type LiveSessionInput } from './live-session.ts';
import { teamForNewPlayer, teamLeaderboard, teamsOf } from './live-teams.ts';

const t0 = new Date(Date.UTC(2026, 11, 14, 10, 0, 0));

const input = (overrides: Partial<LiveSessionInput> = {}): LiveSessionInput => ({
  id: 'live-1' as LiveSessionId,
  schoolId: 'school-1' as SchoolId,
  teacherId: 'teacher-1' as UserId,
  gameId: 'game-1' as GameId,
  classId: 'class-1' as ClassId,
  kind: 'live',
  mode: 'quiz',
  pin: '482913',
  seed: 3,
  questionCount: 4,
  questionSeconds: 20,
  createdAt: t0,
  ...overrides,
});

const player = (id: string, team: number | null, removed = false): LivePlayer => ({
  ...valueOf(
    joinPlayer({
      id: id as LivePlayerId,
      schoolId: 'school-1' as SchoolId,
      sessionId: 'live-1' as LiveSessionId,
      studentId: `student-${id}` as StudentId,
      firstName: id,
      tokenHash: `hash-${id}`,
      joinedAt: t0,
      team,
    }),
  ),
  removedAt: removed ? t0 : null,
});

const answer = (playerId: string, question: number, points: number): LiveAnswer => ({
  schoolId: 'school-1' as SchoolId,
  sessionId: 'live-1' as LiveSessionId,
  playerId: playerId as LivePlayerId,
  question,
  prompt: `Question ${String(question)}`,
  choice: 0,
  text: null,
  value: null,
  correct: points > 0,
  scored: true,
  ms: 1000,
  points,
});

describe('live teams', () => {
  it('plays everyone for themselves unless the teacher picks teams', () => {
    expect(valueOf(createLiveSession(input())).teamCount).toBeNull();
    expect(valueOf(createLiveSession(input({ teamCount: 4 }))).teamCount).toBe(4);
  });

  it('allows 2 to 6 teams, and only in live sessions', () => {
    expect(errorOf(createLiveSession(input({ teamCount: 1 })))).toMatchObject({
      field: 'teamCount',
    });
    expect(errorOf(createLiveSession(input({ teamCount: 7 })))).toMatchObject({
      field: 'teamCount',
    });
    expect(errorOf(createLiveSession(input({ teamCount: 2.5 })))).toMatchObject({
      field: 'teamCount',
    });
    expect(errorOf(createLiveSession(input({ kind: 'self_paced', teamCount: 2 })))).toMatchObject({
      field: 'teamCount',
      code: 'not_allowed',
    });
  });

  it('puts a new player on the team with the fewest players, the first such team on a tie', () => {
    expect(teamForNewPlayer(null, [])).toBeNull();
    expect(teamForNewPlayer(3, [])).toBe(0);
    expect(teamForNewPlayer(3, [player('a', 0)])).toBe(1);
    expect(teamForNewPlayer(3, [player('a', 0), player('b', 1)])).toBe(2);
    expect(teamForNewPlayer(3, [player('a', 0), player('b', 1), player('c', 2)])).toBe(0);
  });

  it('fills the place of a player who was removed', () => {
    const players = [player('a', 0), player('b', 1, true), player('c', 0)];
    expect(teamForNewPlayer(2, players)).toBe(1);
  });

  it("scores a team by its members' average, so a small team can win", () => {
    const players = [player('a', 0), player('b', 0), player('c', 1)];
    const answers = [answer('a', 0, 900), answer('b', 0, 0), answer('c', 0, 800)];
    expect(teamLeaderboard(2, players, answers)).toEqual([
      { team: 1, rank: 1, members: 1, score: 800, correct: 1 },
      { team: 0, rank: 2, members: 2, score: 450, correct: 1 },
    ]);
  });

  it('rounds the average to whole points', () => {
    const players = [player('a', 0), player('b', 0), player('c', 0)];
    const answers = [answer('a', 0, 1000), answer('b', 0, 500)];
    expect(teamLeaderboard(2, players, answers)[0]).toMatchObject({ team: 0, score: 500 });
    const thirds = [answer('a', 0, 100), answer('b', 0, 100), answer('c', 0, 101)];
    expect(teamLeaderboard(2, players, thirds)[0]).toMatchObject({ score: 100 });
  });

  it('leaves removed players out and puts empty teams last, by number', () => {
    const players = [player('a', 2), player('b', 0, true)];
    const answers = [answer('a', 0, 0), answer('b', 0, 1000)];
    expect(teamLeaderboard(3, players, answers).map((row) => [row.team, row.members])).toEqual([
      [2, 1],
      [0, 0],
      [1, 0],
    ]);
  });

  it('breaks a tie in score by team number', () => {
    const players = [player('a', 1), player('b', 0)];
    const answers = [answer('a', 0, 700), answer('b', 0, 700)];
    expect(teamLeaderboard(2, players, answers).map((row) => [row.team, row.rank])).toEqual([
      [0, 1],
      [1, 2],
    ]);
  });

  it('has no team board when everyone plays for themselves', () => {
    expect(teamLeaderboard(null, [player('a', null)], [])).toEqual([]);
  });

  it('names teams by colour, in a fixed order', () => {
    expect(teamsOf(3)).toEqual(['red', 'blue', 'green']);
    expect(teamsOf(null)).toEqual([]);
  });
});

describe('a player on a team', () => {
  it('joins with no team unless one is given', () => {
    expect(player('a', null).team).toBeNull();
    expect(player('a', 2).team).toBe(2);
  });

  it('refuses a team that is not a whole number from 0', () => {
    const base = {
      id: 'a' as LivePlayerId,
      schoolId: 'school-1' as SchoolId,
      sessionId: 'live-1' as LiveSessionId,
      studentId: 'student-a' as StudentId,
      firstName: 'Ana',
      tokenHash: 'hash',
      joinedAt: t0,
    };
    expect(errorOf(joinPlayer({ ...base, team: -1 }))).toMatchObject({ field: 'team' });
    expect(errorOf(joinPlayer({ ...base, team: 0.5 }))).toMatchObject({ field: 'team' });
  });
});
