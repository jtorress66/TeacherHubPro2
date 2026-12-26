/** The item at a place in a list that starts over at its end. */
export function cycle<T>(list: readonly T[], place: number): T {
  const item = list[place % list.length];
  if (item === undefined) throw new Error('An empty list has nothing to go around.');
  return item;
}
