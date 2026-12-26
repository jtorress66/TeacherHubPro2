export interface BoldPart {
  readonly text: string;
  readonly bold: boolean;
}

/**
 * Words between double asterisks, as AI marks the key words of a question for a reader. Only that:
 * a question may hold sums (2*3*4), powers (2**3) or blanks (___), which stay as written.
 */
const marked = /(?<![\d*])\*\*(?=[^\s*])([^*]*[^\s*])\*\*(?![\d*])/gu;

/** A line of text split into plain and bold parts, in order. */
export function boldParts(text: string): readonly BoldPart[] {
  const parts: BoldPart[] = [];
  let from = 0;
  for (const match of text.matchAll(marked)) {
    if (match.index > from) parts.push({ text: text.slice(from, match.index), bold: false });
    parts.push({ text: match[1] ?? '', bold: true });
    from = match.index + match[0].length;
  }
  if (from < text.length) parts.push({ text: text.slice(from), bold: false });
  return parts;
}

/** The same words without the marks, for reading aloud and for screen readers' names. */
export const withoutBold = (text: string): string => text.replace(marked, '$1');
