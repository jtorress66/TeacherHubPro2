/**
 * The small Markdown that plans use: headings, paragraphs, lists, tables, dividers, **bold**,
 * *italic* and runs of underscores as fill-in-the-blank lines. It returns a tree that React renders as
 * elements, never raw HTML, so plan text cannot inject markup.
 */

export type Inline =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'strong'; readonly children: readonly Inline[] }
  | { readonly kind: 'em'; readonly children: readonly Inline[] }
  | { readonly kind: 'blank' }
  /** Only with the `links` option; `href` is always a web or site address. */
  | { readonly kind: 'link'; readonly href: string; readonly children: readonly Inline[] };

export interface MarkdownOptions {
  /** Read `[text](address)` as links (the blog); elsewhere they stay plain text. */
  readonly links?: boolean;
}

/** A web address (https or http) or an address on this site ("/..."); nothing else. */
const isSafeHref = (href: string): boolean =>
  /^https?:\/\/[^\s]+$/u.test(href) || /^\/(?!\/)[^\s]*$/u.test(href);

export type Block =
  | { readonly kind: 'heading'; readonly level: 1 | 2 | 3; readonly content: readonly Inline[] }
  | { readonly kind: 'paragraph'; readonly lines: readonly (readonly Inline[])[] }
  | { readonly kind: 'rule' }
  | {
      readonly kind: 'list';
      readonly ordered: boolean;
      /** The first item's number, so a numbered list split by other text keeps counting. */
      readonly start: number;
      readonly items: readonly (readonly Inline[])[];
    }
  | {
      readonly kind: 'table';
      readonly header: readonly (readonly Inline[])[] | null;
      readonly rows: readonly (readonly (readonly Inline[])[])[];
    };

/** `\_` and other escaped punctuation stand for the character itself. */
const unescape = (text: string): string => text.replace(/\\([\\`*_{}[\]()#+\-.!|])/g, '$1');

const withoutLinks = /\*\*(?<strong>.+?)\*\*|\*(?<em>.+?)\*|_{2,}/g;
const withLinks =
  /\[(?<label>[^\]]+)\]\((?<href>[^)\s]+)\)|\*\*(?<strong>.+?)\*\*|\*(?<em>.+?)\*|_{2,}/g;

/** Text with `**strong**`, `*em*`, blanks (two or more underscores) and, if asked, links. */
export function parseInline(source: string, options: MarkdownOptions = {}): Inline[] {
  const result: Inline[] = [];
  const pattern = options.links === true ? withLinks : withoutLinks;
  let last = 0;
  for (const match of source.matchAll(pattern)) {
    if (match.index > last) result.push({ kind: 'text', text: source.slice(last, match.index) });
    const [whole] = match;
    const { label, href, strong, em } = match.groups ?? {};
    if (label !== undefined && href !== undefined) {
      const children = parseInline(label, options);
      if (isSafeHref(href)) result.push({ kind: 'link', href, children });
      else result.push(...children);
    } else if (strong !== undefined) {
      result.push({ kind: 'strong', children: parseInline(strong, options) });
    } else if (em !== undefined) {
      result.push({ kind: 'em', children: parseInline(em, options) });
    } else result.push({ kind: 'blank' });
    last = match.index + whole.length;
  }
  if (last < source.length) result.push({ kind: 'text', text: source.slice(last) });
  return result;
}

/** A table row's cells; an escaped pipe (`\|`) stays inside its cell. */
const cells = (line: string): Inline[][] =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => parseInline(unescape(cell.trim())));

const isSeparator = (line: string): boolean =>
  /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(line.trim());

const listItem = /^\s*(?:([-*+])|(\d+)[.)])\s+(.*)$/;
const heading = /^(#{1,3})\s+(.*)$/;
/** A divider: a line of only dashes (two or more) or stars (three or more), spaces allowed. */
const isRule = (line: string): boolean => /^(?:-\s*){2,}$|^(?:\*\s*){3,}$/.test(line.trim());

function table(lines: readonly string[]): Block {
  const [first, second, ...rest] = lines;
  if (first !== undefined && second !== undefined && isSeparator(second)) {
    return {
      kind: 'table',
      header: cells(first),
      rows: rest.filter((l) => !isSeparator(l)).map(cells),
    };
  }
  return { kind: 'table', header: null, rows: lines.filter((l) => !isSeparator(l)).map(cells) };
}

export function parseMarkdown(source: string, options: MarkdownOptions = {}): Block[] {
  const blocks: Block[] = [];
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  let index = 0;
  const take = (matches: (line: string) => boolean): string[] => {
    const taken: string[] = [];
    while (index < lines.length && matches(lines[index] ?? '')) taken.push(lines[index++] ?? '');
    return taken;
  };

  while (index < lines.length) {
    const line = lines[index] ?? '';
    const trimmed = line.trim();
    const headingMatch = heading.exec(trimmed);
    const itemMatch = listItem.exec(line);
    if (trimmed === '') {
      index++;
    } else if (isRule(trimmed)) {
      blocks.push({ kind: 'rule' });
      index++;
    } else if (headingMatch) {
      const level = (headingMatch[1] ?? '#').length as 1 | 2 | 3;
      blocks.push({
        kind: 'heading',
        level,
        content: parseInline(unescape(headingMatch[2] ?? ''), options),
      });
      index++;
    } else if (trimmed.startsWith('|')) {
      blocks.push(table(take((l) => l.trim().startsWith('|'))));
    } else if (itemMatch) {
      const ordered = itemMatch[2] !== undefined;
      const items = take((l) => {
        const item = listItem.exec(l);
        return item !== null && (item[2] !== undefined) === ordered;
      });
      blocks.push({
        kind: 'list',
        ordered,
        start: ordered ? Number(itemMatch[2]) : 1,
        items: items.map((item) => parseInline(unescape(listItem.exec(item)?.[3] ?? ''), options)),
      });
    } else {
      const paragraph = take(
        (l) =>
          l.trim() !== '' &&
          !l.trim().startsWith('|') &&
          !heading.test(l.trim()) &&
          !isRule(l) &&
          !listItem.test(l),
      );
      blocks.push({
        kind: 'paragraph',
        lines: paragraph.map((l) => parseInline(unescape(l.trim()), options)),
      });
    }
  }
  return blocks;
}
