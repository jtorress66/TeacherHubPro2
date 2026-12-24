// Reads the Texas rulebook's standards (19 TAC chapters 110 to 113, as positioned text) into codes
// with their descriptions. Pure: the import script does the file work.

export type TxSubject = 'math' | 'ela' | 'science' | 'social_studies';

/** A piece of text as the PDF places it: its left edge, width, baseline and letter size. */
export interface TextPiece {
  readonly x: number;
  readonly width: number;
  readonly y: number;
  readonly size: number;
  readonly text: string;
}

export type PageText = readonly TextPiece[];

/** A section of the rulebook to read: one grade, or one high school course. */
export interface SectionRules {
  readonly section: string;
  readonly subject: TxSubject;
  /** The part of the code that says which grade or course: "2", "Algebra1". */
  readonly place: string;
}

export interface ParsedTxStandard {
  readonly code: string;
  readonly subject: TxSubject;
  /** The grade or the course: the second part of the code. */
  readonly place: string;
  /** The opening words of the statement it belongs to: "Number and operations". */
  readonly strand: string;
  readonly description: string;
}

export interface Line {
  readonly x: number;
  readonly text: string;
}

const top = 730;
const bottom = 50;
/** Smaller letters are raised or lowered ones. */
const smallSize = 7;
/** The gap that separates two words. */
const spaceWidth = 1.2;

const raised: Readonly<Record<string, string>> = {
  '-': '⁻',
  '1': '¹',
  '2': '²',
  '3': '³',
  n: 'ⁿ',
  x: 'ˣ',
};

/** A small piece of text as real characters: "2" above the line is "²", "b" below it "_b". */
function small(piece: TextPiece, line: number): string {
  const text = piece.text;
  if (piece.y < line) return text.trim() === 'x' ? text : `_${text}`;
  if (text.trim() === 'th') return text;
  return text.replace(/./gu, (ch) => raised[ch] ?? ch);
}

/** Puts a line's pieces together, with a space wherever the PDF leaves one. */
function join(pieces: readonly TextPiece[]): string {
  const line = pieces.find((p) => p.size >= smallSize)?.y ?? 0;
  let text = '';
  let end = 0;
  for (const piece of pieces) {
    const next = piece.size < smallSize ? small(piece, line) : piece.text;
    text += piece.x - end > spaceWidth && text !== '' ? ` ${next}` : next;
    end = piece.x + piece.width;
  }
  return text
    .replace(/\s+/gu, ' ')
    .replace(/([⁰-⁹ˣⁿ²³¹])([+=])/gu, '$1 $2')
    .trim();
}

/** A page's lines from top to bottom, without its running header and footer. */
export function linesOf(page: PageText): Line[] {
  const pieces = page.filter((p) => p.text.trim() !== '' && p.y > bottom && p.y < top);
  const rows: { readonly y: number; readonly pieces: TextPiece[] }[] = [];
  const main = pieces.filter((p) => p.size >= smallSize).sort((a, b) => b.y - a.y);
  for (const piece of main) {
    const row = rows.find((r) => Math.abs(r.y - piece.y) < 2);
    if (row === undefined) rows.push({ y: piece.y, pieces: [piece] });
    else row.pieces.push(piece);
  }
  for (const piece of pieces.filter((p) => p.size < smallSize)) {
    const [row] = [...rows].sort((a, b) => Math.abs(a.y - piece.y) - Math.abs(b.y - piece.y));
    row?.pieces.push(piece);
  }
  return rows.map((row) => {
    const sorted = [...row.pieces].sort((a, b) => a.x - b.x);
    return { x: sorted[0]?.x ?? 0, text: join(sorted) };
  });
}

/** One numbered entry: "(2)", "(A)" or "(i)", by how far it is indented. */
interface Entry {
  readonly label: string;
  text: string;
  readonly parts: Entry[];
}

const indents = [108, 144, 180] as const;

/** A numbered line at one of the indents; other text that starts with a bracket is not an entry. */
function labelled(line: Line): { depth: number; label: string; text: string } | null {
  const depth = indents.findIndex((x) => Math.abs(x - line.x) < 3);
  const found = /^\((\d+|[A-Z]{1,2}|[ivx]+)\)\s*(.*)$/u.exec(line.text);
  if (depth < 0 || found === null) return null;
  const label = found[1] ?? '';
  const shape = [/^\d+$/u, /^[A-Z]+$/u, /^[ivx]+$/u][depth];
  return shape?.test(label) === true ? { depth, label, text: found[2] ?? '' } : null;
}

/** The next line after a text: a word broken at its hyphen is put back together. */
function continued(text: string, next: string): string {
  const broken = /\p{L}-$/u.test(text) && !/^(?:and|or)\b/u.test(next);
  return `${text}${broken || text === '' ? '' : ' '}${next}`;
}

/** The numbered entries of a section's "Knowledge and skills" part, each with its parts. */
function entriesOf(lines: readonly Line[]): Entry[] {
  const start = lines.findIndex(
    (l) => l.x < 80 && /^\([a-z]\) Knowledge and skills\./u.test(l.text),
  );
  const root: Entry = { label: '', text: '', parts: [] };
  let open: Entry[] = [root];
  for (const line of start < 0 ? [] : lines.slice(start + 1)) {
    const found = labelled(line);
    // "(x)" also starts a line as part of "f(x)": parts begin with "(i)".
    const partless = found?.depth === 2 && found.label !== 'i' && !open[3];
    if (found === null || partless) {
      const current = open.at(-1);
      if (current !== undefined) current.text = continued(current.text, line.text);
      continue;
    }
    const entry: Entry = { label: found.label, text: found.text, parts: [] };
    open = open.slice(0, found.depth + 1);
    open.at(-1)?.parts.push(entry);
    open.push(entry);
  }
  return root.parts;
}

/** An entry without the punctuation that joins it to the next one. */
function clean(text: string): string {
  const joined = text
    .replace(/\blogb ?\(/gu, 'log_b(')
    .replace(/\)\/ \(/gu, ')/(')
    .replace(/\b([xy])([12])\b/gu, (_, name: string, n: string) => name + (n === '1' ? '₁' : '₂'))
    .replace(/[;,]\s*(?:and|or)$/u, '')
    .replace(/[;,]$/u, '')
    .trim();
  return /\b\p{L}\.\p{L}\.$/u.test(joined) ? joined : joined.replace(/\.$/u, '');
}

const order = {
  number: (label: string) => Number(label),
  letter: (label: string) => label.charCodeAt(0) - 64,
  roman: (label: string) =>
    ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii'].indexOf(
      label,
    ) + 1,
};

export interface ParsedChapter {
  readonly standards: readonly ParsedTxStandard[];
  /** Anything that shows the text was not read as it should be. */
  readonly problems: readonly string[];
}

/** The lines of each section, by its number; its "Source" note ends it. */
function sectionsOf(lines: readonly Line[]): Map<string, Line[]> {
  const sections = new Map<string, Line[]>();
  let current: Line[] | null = null;
  for (const line of lines) {
    const heading = line.x < 80 ? /^§(\d{3}\.\d+)\. /u.exec(line.text) : null;
    if (heading !== null) sections.set(heading[1] ?? '', (current = []));
    else if (line.x < 80 && /^(?:Source|Statutory Authority):/u.test(line.text)) current = null;
    else current?.push(line);
  }
  return sections;
}

/** Reads the wanted sections of a chapter into codes such as "TEKS.Math.2.4.A". */
export function parseChapter(
  pages: readonly PageText[],
  subjectCode: string,
  wanted: readonly SectionRules[],
): ParsedChapter {
  const sections = sectionsOf(pages.flatMap(linesOf));
  const standards: ParsedTxStandard[] = [];
  const problems: string[] = [];

  for (const { section, subject, place } of wanted) {
    const lines = sections.get(section);
    if (lines === undefined) {
      problems.push(`§${section} not found`);
      continue;
    }
    const base = `TEKS.${subjectCode}.${place}`;
    const inOrder = (entries: readonly Entry[], prefix: string, at: (label: string) => number) => {
      entries.forEach((entry, index) => {
        const previous = entries[index - 1];
        if (at(entry.label) === (previous === undefined ? 0 : at(previous.label)) + 1) return;
        problems.push(
          `${prefix}.${entry.label} comes ${previous === undefined ? 'first' : `after ${prefix}.${previous.label}`}`,
        );
      });
    };
    const statements = entriesOf(lines);
    inOrder(statements, base, order.number);
    for (const statement of statements) {
      const code = `${base}.${statement.label}`;
      const strand = /^(.+?)\.(?:\s|$)/u.exec(statement.text)?.[1] ?? statement.text;
      const add = (own: string, description: string) =>
        standards.push({
          code: own,
          subject,
          place,
          strand,
          description: clean(description),
        });
      if (statement.parts.length === 0) {
        add(code, statement.text.slice(strand.length + 1).trim() || statement.text);
      }
      inOrder(statement.parts, code, order.letter);
      for (const expectation of statement.parts) {
        const own = `${code}.${expectation.label}`;
        const items = expectation.parts.map((item) => `(${item.label}) ${item.text}`);
        add(own, [expectation.text, ...items].join(' '));
        inOrder(expectation.parts, own, order.roman);
        const stem = expectation.text.replace(/:$/u, '');
        for (const item of expectation.parts) add(`${own}.${item.label}`, `${stem} ${item.text}`);
      }
    }
  }
  return { standards, problems };
}
