/**
 * How two school names are compared: capitals, accents, spaces and punctuation do not count, so
 * "Colegio San José" and "colegio  san jose" are the same school name.
 */
export function schoolNameKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’`]/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Whether a name is "My School" (in any of the given languages), which every account starts with. */
export const isPlaceholderSchoolName = (name: string, placeholders: readonly string[]): boolean =>
  placeholders.some((placeholder) => schoolNameKey(placeholder) === schoolNameKey(name));

/** A name another school already uses, told apart by its town: "Colegio San José (Ponce)". */
export const schoolNameWithTown = (name: string, town: string): string =>
  `${name.trim()} (${town.trim()})`;
