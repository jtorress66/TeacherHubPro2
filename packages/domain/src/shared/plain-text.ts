const tableRow = /^\s*\|(.*)\|\s*$/u;
const tableRule = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*\|?\s*$/u;
const rule = /^\s*\*{3,}\s*$/u;
const fence = /^\s*```/u;

/** Bold, italic and code marks around words; never blanks (___), sums (3 * 4) or file_names. */
const inline = (line: string): string =>
  line
    .replace(/\\([_*#|`])/gu, '$1')
    .replace(/\*\*/gu, '')
    .replace(/(?<![_\w])__(?=[^\s_])(.+?)(?<=[^\s_])__(?![_\w])/gu, '$1')
    .replace(/(?<![*\w])\*(?=[^\s*])([^*]+?)(?<=[^\s*])\*(?![*\w])/gu, '$1')
    .replace(/(?<![_\w])_(?=[^\s_])([^_]+?)(?<=[^\s_])_(?![_\w])/gu, '$1')
    .replace(/`([^`]+)`/gu, '$1');

function plainLine(line: string): string {
  const row = tableRow.exec(line)?.[1];
  if (row !== undefined) {
    return row
      .split('|')
      .map((cell) => inline(cell).trim())
      .filter(Boolean)
      .join(' · ');
  }
  return inline(
    line
      .replace(/^\s*#{1,6}\s+/u, '')
      .replace(/^\s*>\s?/u, '')
      .replace(/^(\s*)[*+•]\s+/u, '$1- '),
  );
}

/**
 * Text as a person would type it in a plain box or read it on paper: AI formatting marks removed,
 * lists kept, and tables as one line per row.
 */
export const plainText = (markdown: string): string =>
  markdown
    .split(/\r?\n/u)
    .filter((line) => !tableRule.test(line) && !rule.test(line) && !fence.test(line))
    .map(plainLine)
    .join('\n')
    .replace(/\n{3,}/gu, '\n\n')
    .trim();
