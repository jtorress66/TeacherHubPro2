/** A source of numbers in [0, 1). Rounds take one so a seed always rebuilds the same round. */
export type Random = () => number;

/** mulberry32: a small, fast seeded generator (not for secrets). */
export function seededRandom(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A shuffled copy (Fisher–Yates). */
export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const held = copy[i] as T;
    copy[i] = copy[j] as T;
    copy[j] = held;
  }
  return copy;
}

/**
 * The places 0..length-1 shuffled. It draws the same numbers as `shuffle` on a list that long,
 * so `order.map((i) => items[i])` equals `shuffle(items)` for the same seed.
 */
export const shuffledOrder = (length: number, random: Random): number[] =>
  shuffle(
    Array.from({ length }, (_, index) => index),
    random,
  );

/** The items shuffled (as `shuffle` would), with which original place each one came from. */
export function shuffledWithOrder<T>(
  items: readonly T[],
  random: Random,
): { readonly order: number[]; readonly items: T[] } {
  const order = shuffledOrder(items.length, random);
  return {
    order,
    items: order.flatMap((index) => {
      const item = items[index];
      return item === undefined ? [] : [item];
    }),
  };
}

/** A whole number in [0, max). */
export const randomInt = (random: Random, max: number): number => Math.floor(random() * max);
