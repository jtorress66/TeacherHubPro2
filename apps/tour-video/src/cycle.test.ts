import { expect, it } from 'vitest';
import { cycle } from './cycle.ts';

it('goes around a list, and refuses an empty one', () => {
  expect([0, 1, 2, 3].map((i) => cycle(['a', 'b', 'c'], i))).toEqual(['a', 'b', 'c', 'a']);
  expect(() => cycle([], 0)).toThrow();
});
