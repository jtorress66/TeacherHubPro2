/**
 * The check a share must pass before anyone else sees it: no student's name from the teacher's
 * school roster, no email address and no phone number. Plain rules, no AI.
 */
export const personalInfoKinds = ['student_name', 'email', 'phone'] as const;
export type PersonalInfoKind = (typeof personalInfoKinds)[number];

export interface PersonalInfoFinding {
  readonly kind: PersonalInfoKind;
  /** What was found, as written, so the teacher knows what to remove. */
  readonly text: string;
}

export interface RosterName {
  readonly firstName: string;
  readonly lastName: string;
}

/** Names shorter than this are left out: they match too many ordinary words. */
const shortestName = 3;

const emailPattern = /[^\s@<>()[\]"',;:]+@[^\s@<>()[\]"',;:]+\.[a-z]{2,}/giu;
/** Ten digits as a phone number is written: 787-555-0123, (787) 555 0123, +1 787.555.0123. */
const phonePattern = /(?<!\d)(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/gu;

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/** Each part of the roster's names (first and last, split at spaces and hyphens), once each. */
function nameParts(roster: readonly RosterName[]): string[] {
  const parts = roster.flatMap((s) => `${s.firstName} ${s.lastName}`.split(/[\s-]+/u));
  return [...new Set(parts.map((p) => p.trim()).filter((p) => p.length >= shortestName))];
}

/** A name written as a name: a whole word starting with a capital, in any accent or case after. */
function namesIn(text: string, parts: readonly string[]): string[] {
  return parts.flatMap((part) => {
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escape(part)}(?![\\p{L}\\p{N}])`, 'giu');
    return [...text.matchAll(pattern)]
      .map((match) => match[0])
      .filter((found) => !found.startsWith(found.charAt(0).toLocaleLowerCase()));
  });
}

/** Everything the check finds in the texts, each once, names first. */
export function personalInfoIn(
  texts: readonly string[],
  roster: readonly RosterName[],
): PersonalInfoFinding[] {
  const parts = nameParts(roster);
  const found = texts.flatMap((text) => [
    ...namesIn(text, parts).map((t) => ({ kind: 'student_name' as const, text: t })),
    ...[...text.matchAll(emailPattern)].map((m) => ({ kind: 'email' as const, text: m[0] })),
    ...[...text.matchAll(phonePattern)].map((m) => ({ kind: 'phone' as const, text: m[0] })),
  ]);
  const seen = new Set<string>();
  return found
    .filter((f) => {
      const key = `${f.kind}:${f.text.toLocaleLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => personalInfoKinds.indexOf(a.kind) - personalInfoKinds.indexOf(b.kind));
}

/** Every piece of text inside a value (a share's content), at any depth. */
export function textsOf(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(textsOf);
  if (typeof value === 'object' && value !== null) return Object.values(value).flatMap(textsOf);
  return [];
}
