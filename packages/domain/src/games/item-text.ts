import { ok, type Result } from '../shared/result.ts';
import { invalid, requiredText, type ValidationError } from '../shared/validation.ts';

// The text rules every game item shares: short, required, never left as filler.

export const maxItemTextLength = 300;
export const minOptions = 2;
export const maxOptions = 6;

/** Filler a model or a hurried teacher leaves behind (from the original app's validator). */
const placeholderPatterns: readonly RegExp[] = [
  // A note to finish something. Never the word alone: "todo" is "all" in Spanish and "a whole" in
  // Portuguese, as in "uma parte de um todo".
  /^\W*TODO\b(?!\s+\p{Lu}{2})/u,
  /^\W*todo\s*:/i,
  /\bTODO\s*:|[.!?]\s+TODO$/,
  /lorem ipsum/i,
  /your (answer|question|text) here/i,
  /^option [a-f]$/i,
  /\[insert/i,
  /\bplaceholder\b/i,
  /\btbd\b/i,
];

export const isPlaceholder = (text: string): boolean =>
  placeholderPatterns.some((pattern) => pattern.test(text.trim()));

export const sameText = (a: string): string => a.trim().toLocaleLowerCase();

export type Checked<T> = Result<T, ValidationError>;

/** A required, short, non-placeholder text. */
export function itemText(field: string, value: string): Checked<string> {
  const text = requiredText(field, value, maxItemTextLength);
  if (!text.ok) return text;
  return isPlaceholder(text.value) ? invalid(field, 'not_allowed') : text;
}

/** Texts that must all differ; `same` says when two count as the same (case only, by default). */
export function distinctTexts(
  field: string,
  values: readonly string[],
  same: (text: string) => string = sameText,
): Checked<string[]> {
  const texts: string[] = [];
  for (const value of values) {
    const text = itemText(field, value);
    if (!text.ok) return text;
    if (texts.some((seen) => same(seen) === same(text.value))) {
      return invalid(field, 'duplicate');
    }
    texts.push(text.value);
  }
  return ok(texts);
}

/** Text compared without case, accents, extra spaces or end punctuation, as typed answers are. */
export const normalisedAnswer = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase()
    .replace(/\s+/gu, ' ')
    .trim()
    .replace(/[.!?,;:]+$/u, '');
