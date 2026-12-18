/** What a student's name becomes before a teacher's own words go to the AI. */
export const studentPlaceholder = '[student]';

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/**
 * The text with every name of the teacher's students replaced by {@link studentPlaceholder}:
 * full names first, then first and last names on their own, as whole words in any case.
 * Names shorter than two letters are left, so single initials don't erase ordinary words.
 * A common word that is also a student's name ("Rose") is replaced too: safety comes first.
 */
export function redactNames(
  text: string,
  students: readonly { readonly firstName: string; readonly lastName: string }[],
): string {
  const names = new Set<string>();
  for (const s of students) {
    const first = s.firstName.trim();
    const last = s.lastName.trim();
    if (first !== '' && last !== '') {
      names.add(`${first} ${last}`);
      names.add(`${last} ${first}`);
      names.add(`${last}, ${first}`);
    }
    for (const part of [first, last, ...first.split(/\s+/u), ...last.split(/[\s-]+/u)]) {
      if (part.length >= 2) names.add(part);
    }
  }
  if (names.size === 0) return text;
  const pattern = [...names]
    .sort((a, b) => b.length - a.length)
    .map((name) => escape(name).replace(/\s+/gu, '\\s+'))
    .join('|');
  return text.replace(
    new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, 'giu'),
    studentPlaceholder,
  );
}
