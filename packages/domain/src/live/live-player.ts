import type { LivePlayerId, LiveSessionId, SchoolId, StudentId } from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, requiredText, type ValidationError } from '../shared/validation.ts';
import { questionLimitMs, type LiveSession } from './live-session.ts';

/** A roster student who joined a session by tapping their name. */
export interface LivePlayer {
  readonly id: LivePlayerId;
  readonly schoolId: SchoolId;
  readonly sessionId: LiveSessionId;
  readonly studentId: StudentId;
  /** Shown on the big screen: first names only. */
  readonly firstName: string;
  /** Lets the same device reconnect; only its hash is stored. */
  readonly tokenHash: string;
  readonly joinedAt: Date;
  readonly removedAt: Date | null;
  /** The player's team (0 = the first colour); null when everyone plays for themselves. */
  readonly team: number | null;
}

export type LivePlayerInput = Omit<LivePlayer, 'removedAt' | 'team'> & {
  readonly team?: number | null;
};

/** One answer to one question; the server times and scores it. */
export interface LiveAnswer {
  readonly schoolId: SchoolId;
  readonly sessionId: LiveSessionId;
  readonly playerId: LivePlayerId;
  readonly question: number;
  /** The question's text, so insights can match it across sessions (each shuffles its order). */
  readonly prompt: string;
  /** The tapped option; -1 for a typed or slider answer. */
  readonly choice: number;
  /** What a student typed: shown only to the teacher, after the game. */
  readonly text: string | null;
  /** A slider's number. */
  readonly value: number | null;
  readonly correct: boolean;
  /** False for a poll vote, which has no right answer and never counts. */
  readonly scored: boolean;
  /** How long the answer took, for points and ties; 0 for a student with extra time. */
  readonly ms: number;
  readonly points: number;
}

export function joinPlayer(input: LivePlayerInput): Result<LivePlayer, ValidationError> {
  const firstName = requiredText('firstName', input.firstName);
  if (!firstName.ok) return firstName;
  const team = input.team ?? null;
  if (team !== null && (!Number.isInteger(team) || team < 0))
    return invalid('team', 'invalid_format');
  return ok({ ...input, firstName: firstName.value, removedAt: null, team });
}

export const removePlayer = (player: LivePlayer, now: Date): LivePlayer => ({
  ...player,
  removedAt: player.removedAt ?? now,
});

export const maxLivePoints = 1000;
const streakBonus = 100;
const maxStreakBonus = 500;

/** Up to 1000 for a correct answer (half of it for speed), plus 100 per answer in a row before. */
export function livePoints(answer: {
  readonly correct: boolean;
  readonly ms: number;
  readonly limitMs: number;
  readonly streakBefore: number;
}): number {
  if (!answer.correct) return 0;
  const share = Math.min(answer.ms, answer.limitMs) / answer.limitMs;
  const speed = Math.round(maxLivePoints * (1 - share / 2));
  return speed + Math.min(answer.streakBefore * streakBonus, maxStreakBonus);
}

/**
 * Correct answers in a row just before `question`; a wrong or missed one ends it, and a poll
 * vote is passed over.
 */
function streakBefore(previous: readonly LiveAnswer[], question: number): number {
  const byQuestion = new Map(previous.map((a) => [a.question, a]));
  let streak = 0;
  for (let q = question - 1; q >= 0; q -= 1) {
    const answer = byQuestion.get(q);
    if (answer?.scored === false) continue;
    if (answer?.correct !== true) break;
    streak += 1;
  }
  return streak;
}

export interface AnswerInput {
  readonly session: LiveSession;
  readonly player: LivePlayer;
  /** The player's earlier answers in this session. */
  readonly previous: readonly LiveAnswer[];
  readonly question: number;
  readonly prompt: string;
  readonly choice: number;
  readonly text?: string | null;
  readonly value?: number | null;
  readonly correct: boolean;
  /** How much of the points it earns, from 0 to 1 (a close slider answer earns part). */
  readonly credit?: number;
  /** False for a poll vote. */
  readonly scored?: boolean;
  /** The student has extra time: in time, the answer counts as given at once. */
  readonly extraTime?: boolean;
  readonly now: Date;
}

/** One answer to the question on screen, in time, once. */
export function answerQuestion(input: AnswerInput): Result<LiveAnswer, ValidationError> {
  const { session, player, question } = input;
  const onScreen = session.status === 'question' && session.current === question;
  if (!onScreen || player.removedAt !== null) return invalid('answer', 'not_allowed');
  if (input.previous.some((a) => a.question === question)) return invalid('answer', 'duplicate');
  const started = session.questionStartedAt?.getTime() ?? input.now.getTime();
  const elapsed = Math.max(0, input.now.getTime() - started);
  const limitMs = questionLimitMs(session);
  if (elapsed > limitMs) return invalid('answer', 'out_of_range');
  const ms = input.extraTime === true ? 0 : elapsed;
  const scored = input.scored ?? true;
  const full = livePoints({
    correct: scored && input.correct,
    ms,
    limitMs,
    streakBefore: streakBefore(input.previous, question),
  });
  return ok({
    schoolId: player.schoolId,
    sessionId: session.id,
    playerId: player.id,
    question,
    prompt: input.prompt,
    choice: input.choice,
    text: input.text ?? null,
    value: input.value ?? null,
    correct: scored && input.correct,
    scored,
    ms,
    points: Math.round(full * (input.credit ?? 1)),
  });
}

export interface LiveStanding {
  readonly score: number;
  readonly correct: number;
  readonly answered: number;
  /** Correct answers in a row up to the latest one. */
  readonly streak: number;
  readonly bestStreak: number;
  readonly totalMs: number;
}

export function standingOf(playerId: LivePlayerId, answers: readonly LiveAnswer[]): LiveStanding {
  const own = answers
    .filter((a) => a.playerId === playerId && a.scored)
    .sort((a, b) => a.question - b.question);
  let streak = 0;
  let bestStreak = 0;
  let last = -1;
  // Poll questions (anyone's vote shows which they are) never break a streak.
  const polls = new Set(answers.filter((a) => !a.scored).map((a) => a.question));
  const follows = (question: number) => {
    for (let q = last + 1; q < question; q += 1) if (!polls.has(q)) return false;
    return true;
  };
  for (const a of own) {
    streak = a.correct && follows(a.question) ? streak + 1 : a.correct ? 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
    last = a.question;
  }
  return {
    score: own.reduce((sum, a) => sum + a.points, 0),
    correct: own.filter((a) => a.correct).length,
    answered: own.length,
    streak,
    bestStreak,
    totalMs: own.reduce((sum, a) => sum + a.ms, 0),
  };
}

export interface LiveLeaderboardRow extends LiveStanding {
  readonly rank: number;
  readonly playerId: LivePlayerId;
  readonly firstName: string;
}

/** Players still in the game, by points, then by less time, then by who joined first. */
export function liveLeaderboard(
  players: readonly LivePlayer[],
  answers: readonly LiveAnswer[],
): LiveLeaderboardRow[] {
  return players
    .filter((p) => p.removedAt === null)
    .map((p) => ({ player: p, standing: standingOf(p.id, answers) }))
    .sort(
      (a, b) =>
        b.standing.score - a.standing.score ||
        a.standing.totalMs - b.standing.totalMs ||
        a.player.joinedAt.getTime() - b.player.joinedAt.getTime(),
    )
    .map(({ player, standing }, index) => ({
      ...standing,
      rank: index + 1,
      playerId: player.id,
      firstName: player.firstName,
    }));
}

export interface QuestionStats {
  readonly answered: number;
  readonly correct: number;
  readonly percentCorrect: number | null;
  /** How many tapped each option. */
  readonly distribution: readonly number[];
  /** Slider answers, smallest first (no names). */
  readonly values: readonly number[];
}

export function questionStats(
  answers: readonly LiveAnswer[],
  question: number,
  optionCount: number,
): QuestionStats {
  const forQuestion = answers.filter((a) => a.question === question);
  const scored = forQuestion.filter((a) => a.scored);
  const correct = scored.filter((a) => a.correct).length;
  const distribution = Array.from(
    { length: optionCount },
    (_, option) => forQuestion.filter((a) => a.choice === option).length,
  );
  return {
    answered: forQuestion.length,
    correct,
    percentCorrect: scored.length === 0 ? null : Math.round((correct / scored.length) * 100),
    distribution,
    values: forQuestion.flatMap((a) => (a.value === null ? [] : [a.value])).sort((a, b) => a - b),
  };
}

/**
 * How students appear when picking their name: first names, with a last initial only where two
 * first names match. Sorted by name.
 */
export function rosterNames(
  students: readonly {
    readonly id: StudentId;
    readonly firstName: string;
    readonly lastName: string;
  }[],
): { readonly studentId: StudentId; readonly name: string }[] {
  const key = (name: string) => name.trim().toLocaleLowerCase();
  const counts = new Map<string, number>();
  for (const s of students) counts.set(key(s.firstName), (counts.get(key(s.firstName)) ?? 0) + 1);
  return students
    .map((s) => ({
      studentId: s.id,
      name:
        (counts.get(key(s.firstName)) ?? 0) > 1
          ? `${s.firstName.trim()} ${s.lastName.trim().charAt(0)}.`
          : s.firstName.trim(),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}
