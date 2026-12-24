import type { TxSubject } from './parse.ts';

/** The rulebook's English strands as a lesson plan's standards categories. */
const categories: readonly (readonly [RegExp, string])[] = [
  [/--oral language$/u, 'listening_speaking'],
  [/--vocabulary$/u, 'language'],
  [/^Developing and sustaining foundational language skills/u, 'foundational_skills'],
  [/^(?:Comprehension|Response|Multiple genres|Author's purpose)/u, 'reading'],
  [/^(?:Composition|Inquiry and research)/u, 'writing'],
];

/** Where a standard goes in a plan: its category, or "other" for subjects without them. */
export function categoryOf(subject: TxSubject, strand: string): string {
  if (subject !== 'ela') return 'other';
  const found = categories.find(([pattern]) => pattern.test(strand));
  if (found === undefined) throw new Error(`No plan category for "${strand}"`);
  return found[1];
}
