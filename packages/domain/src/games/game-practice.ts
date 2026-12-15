import type { GameContent } from './content.ts';
import type { GameMode } from './game-mode.ts';
import type { GameModeId } from './mode-registry.ts';

/**
 * The game items a round missed (wrong or unanswered), as the game numbers them, smallest first.
 * Items that do not count (polls) are never missed. Null when the mode has no practice.
 */
export function missedItems(
  mode: GameMode,
  content: GameContent,
  seed: number,
  answers: unknown,
): number[] | null {
  const order = mode.order(content, seed);
  if (order === null) return null;
  const { results } = mode.score(content, seed, answers);
  const counts = mode.counts(content, seed);
  // An item may show in several places (each item of a group to sort): it is missed once.
  const missed = order.filter((_, place) => counts[place] !== false && results[place] !== true);
  return [...new Set(missed)].sort((a, b) => a - b);
}

/**
 * A practice round's misses, numbered as in the game: practice content keeps the game's order,
 * so practice item i is the i-th smallest of the items practised.
 */
export function practisedItems(focus: readonly number[], missed: readonly number[]): number[] {
  const sorted = [...focus].sort((a, b) => a - b);
  return missed.flatMap((item) => {
    const own = sorted[item];
    return own === undefined ? [] : [own];
  });
}

/** Modes practised as another (time attack's clock goes: practice is calm). A new one is an entry. */
const practisedAs: Partial<Record<GameModeId, GameModeId>> = { time_attack: 'quiz' };

export const practiceModeOf = (mode: GameModeId): GameModeId => practisedAs[mode] ?? mode;
