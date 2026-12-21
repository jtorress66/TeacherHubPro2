/** The learning-support areas ticked on an AI form, or nothing when none is ticked. */
export function supportsField(data: FormData): { supports?: string[] } {
  const supports = data.getAll('supports').filter((value) => typeof value === 'string');
  return supports.length === 0 ? {} : { supports };
}
