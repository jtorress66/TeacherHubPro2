/** The supports ticked and the interest boxes, as sent; the domain checks them. */
export function profileChoices(data: FormData): {
  readonly supports: readonly string[];
  readonly interests: readonly string[];
} {
  const strings = (key: string) =>
    data.getAll(key).filter((value): value is string => typeof value === 'string');
  return { supports: strings('supports'), interests: strings('interest') };
}
