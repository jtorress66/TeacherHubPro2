import type { StandardDomain } from '../../packages/domain/src/lesson-plans/plan-standards.ts';
import type { StateRow } from '../../packages/domain/src/standards/state-list.ts';
import { plainMath } from './plain-math.ts';
import { gradesOf, oneLine, typed } from './rows.ts';

const entities: Readonly<Record<string, string>> = {
  amp: '&',
  gt: '>',
  lt: '<',
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
  times: '×',
  deg: '°',
  cent: '¢',
  frac12: '½',
  frac14: '¼',
  frac34: '¾',
};

/** Grade 3's page stops short here; the state's Word file has the last word. */
const cutShort = /(the precise meaning of key words and)(?=<)/u;

/** Grade 5's page repeats the next standard's words here; the state's Word file does not. */
const repeated =
  /(or equations to represent the problem\.)Apply and extend previous understandings of division[^<]*/u;

/** The page without its icons, footnote marks and the words only a screen reader says. */
const readable = (html: string) =>
  html
    .replace(repeated, '$1')
    .replace(cutShort, '$1 phrases.')
    .replace(/<em class="[^"]*fa-plus[^"]*"[^>]*><\/em>/gu, '+')
    .replace(/<span class="sr-only">[^<]*<\/span>/gu, '')
    .replace(/<sup>\s*<a [^>]*>[^<]*<\/a>\s*(?:<\/sup>)?/gu, '');

function text(html: string): string {
  const plain = html.replace(/<[^>]*>/gu, '').replace(/&(\w+);/gu, (_, name: string) => {
    const sign = entities[name];
    if (sign === undefined) throw new Error(`Unknown sign &${name};`);
    return sign;
  });
  return oneLine(plainMath(plain))
    .replace(/\s*\u2062\s*|\s(?=[.,;)°])/gu, '')
    .replace(/\(\s*\+\s*\)/gu, '(+)');
}

interface Item {
  readonly own: string;
  readonly parts: readonly string[];
}

/** A list's items, each with the items of a list inside it. */
function itemsOf(list: string): Item[] {
  const items: { own: string; parts: string[] }[] = [];
  let depth = 0;
  for (const piece of list.split(/(<\/?(?:ol|li)\b[^>]*>)/u)) {
    const item = items.at(-1);
    if (piece.startsWith("<ol")) depth += 1;
    else if (piece.startsWith("</ol")) {
      depth -= 1;
      if (depth === 0) break;
    } else if (piece.startsWith("<li")) {
      if (depth > 2) throw new Error('A list inside a list inside a list');
      if (depth === 1) items.push({ own: '', parts: [] });
      else item?.parts.push('');
    } else if (item !== undefined && !piece.startsWith("</li")) {
      if (depth === 1) item.own += piece;
      else if (item.parts.length > 0) item.parts.push(`${item.parts.pop() ?? ''}${piece}`);
    }
  }
  return items.map(({ own, parts }) => ({ own: text(own), parts: parts.map(text) }));
}

/** A standard and its lettered parts, each with a code of its own. */
function rowsOf(
  [code, subject, place, domain]: readonly [string, 'math' | 'ela', string, StandardDomain],
  item: Item,
  firstLetter: 'a' | 'A',
): StateRow[] {
  const letter = (index: number) => String.fromCharCode(firstLetter.charCodeAt(0) + index);
  const parts = item.parts.map((part, i) => `${letter(i)}. ${part}`);
  const stem = item.own.endsWith(':') ? `${item.own} ` : '';
  return [
    [code, subject, place, domain, [item.own, ...parts].join(' ')],
    ...item.parts.map((part, i): StateRow => [
      `${code}.${letter(i)}`,
      subject,
      place,
      domain,
      stem + part,
    ]),
  ];
}

/** A math page: domains, lettered clusters, and standards numbered through each domain. */
export function parseMath(html: string, band: string): StateRow[] {
  const rows: StateRow[] = [];
  let domain = '';
  let cluster = '';
  // A list inside another one is lettered, and stays with it.
  for (const block of readable(html).split(/(?=<h[1-6]\b|<ol\b(?![^>]*alpha))/u)) {
    const heading = /^<h([1-6])([^>]*)>(.*?)<\/h\1>/su.exec(block);
    if (heading !== null) {
      const [, level, attributes = '', inner = ''] = heading;
      if (level === '4') cluster = /^([A-Z])\./u.exec(text(inner))?.[1] ?? '';
      else if (attributes.includes('sectionTitle')) {
        const code = /\(([\dKNAFGS]\.[A-Z]+)\)/u.exec(inner)?.[1];
        // Kindergarten's geometry is the one domain whose heading leaves its code out.
        domain = code ?? (text(inner) === 'Geometry' ? `${band}.G` : '');
        cluster = '';
      } else domain = '';
      continue;
    }
    if (domain === '' || cluster === '' || !block.startsWith('<ol')) continue;
    const first = Number(/^<ol[^>]*start="(\d+)"/u.exec(block)?.[1] ?? '1');
    itemsOf(block).forEach((item, index) => {
      const code = `${domain}.${cluster}.${String(first + index)}`;
      rows.push(...rowsOf([code, 'math', gradesOf(band), 'other'], item, 'a'));
    });
  }
  return rows;
}

function categoryOf(code: string): StandardDomain {
  if (/^L\.(?:RF|WF)\./u.test(code)) return 'foundational_skills';
  if (code.startsWith('L.')) return 'language';
  if (code.startsWith('R')) return 'reading';
  return code.startsWith('SL.') ? 'listening_speaking' : 'writing';
}

const englishCode = /^((?:L|RL|RI|W|SL)\.[A-Z]{2}\.\s?(K|\d+(?:[–-]\d+)?)\.\d+)\.?\s+(.*)$/u;

/** An English page: each standard is a paragraph with its code, and a list of lettered parts. */
export function parseEnglish(html: string): StateRow[] {
  const rows: StateRow[] = [];
  const pattern = /<p[^>]*>((?:(?!<\/p>).)*)<\/p>\s*(<ol\b.*?<\/ol>)?/gsu;
  for (const [, paragraph = '', list] of readable(html).matchAll(pattern)) {
    if (!/^\s*(?:L|RL|RI|W|SL)\./u.test(paragraph)) continue;
    const found = englishCode.exec(text(paragraph));
    if (found === null) throw new Error(`Not read: ${paragraph}`);
    const code = typed(found[1] ?? '');
    const parts = list === undefined ? [] : itemsOf(list).map(({ own }) => own);
    rows.push(
      ...rowsOf(
        [code, 'ela', gradesOf(typed(found[2] ?? '')), categoryOf(code)],
        { own: found[3] ?? '', parts },
        'A',
      ),
    );
  }
  return rows;
}
