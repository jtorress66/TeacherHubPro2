import { z } from 'zod';
import { maxGameItems } from '@thp/domain';

// What the game player sends to start and finish a round. Only the shape is checked here; the
// game mode scores the answers on the server.

/** The game items a practice round plays (the ones the student missed). */
const practice = z.array(z.number().int().min(0)).min(1).max(maxGameItems).optional();

export const roundStartInput = z.object({
  gameId: z.string().min(1),
  mode: z.string().optional(),
  practice,
});

export const roundFinishInput = z.object({
  gameId: z.string().min(1),
  mode: z.string().min(1),
  seed: z.number(),
  answers: z.unknown(),
  durationMs: z.number(),
  practice,
});

/** `{ practice }` when the player is practising, else nothing (a full round). */
export const practiceOf = (input: {
  readonly practice?: readonly number[] | undefined;
}): { practice?: readonly number[] } =>
  input.practice === undefined ? {} : { practice: input.practice };

/** The finished round's own fields, leaving practice to `practiceOf`. */
export const withoutPractice = (input: z.infer<typeof roundFinishInput>) => ({
  gameId: input.gameId,
  mode: input.mode,
  seed: input.seed,
  answers: input.answers,
  durationMs: input.durationMs,
});
