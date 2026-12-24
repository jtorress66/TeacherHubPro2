import type { StandardDomain } from '../../packages/domain/src/lesson-plans/plan-standards.ts';
import type { StateRow } from '../../packages/domain/src/standards/state-list.ts';
import { gradesOf, oneLine, typed } from './rows.ts';

export type SheetRows = readonly (readonly string[])[];

/** The sheet's English domains; research and media literacy has no plan category of its own. */
const domains: Readonly<Record<string, StandardDomain>> = {
  R: 'reading',
  W: 'writing',
  L: 'language',
  SLDF: 'listening_speaking',
  RML: 'other',
};

/** The "ELA26 and Connections" sheet: order, code, grade, domain, number, standard. */
export function parseEnglish(sheet: SheetRows): StateRow[] {
  return sheet.flatMap(([, code = '', grade = '', domain = '', , standard = '']): StateRow[] => {
    if (!code.startsWith('ELA.') || standard.startsWith("Not in ")) return [];
    const category = domains[domain];
    if (category === undefined) throw new Error(`No plan category for "${domain}"`);
    return [[typed(code), 'ela', gradesOf(typed(grade)), category, oneLine(standard)]];
  });
}

/** The sheet's name for each high school course, and its id in the app. */
const courses: Readonly<Record<string, string>> = {
  'ALG 1': 'Algebra1',
  GEO: 'Geometry',
  'ALG 2': 'Algebra2',
  'INT 1': 'Integrated1',
  'INT 2': 'Integrated2',
  'INT 3': 'Integrated3',
  'HS-3rd Cr+': 'ThirdCredit',
};
const general = 'ThirdCredit';

/** A note about scheduling, repeated before each "(+)" standard. */
const plusNote = /^Plus standards are addressed in credits 3 and 4[^\n]*\n/u;

interface Wording {
  readonly code: string;
  readonly places: string[];
  readonly description: string;
}

/**
 * The K-8 sheet (code, grade, domain, standard) and the high school one (order, code, course,
 * domain, standard). A high school code is in several courses, sometimes with other words: one row
 * for each wording. The third-credit course has them all in their general words, and comes last.
 */
export function parseMath(lower: SheetRows, high: SheetRows): StateRow[] {
  const elementary = lower.flatMap(([code = '', grade = '', , standard = '']): StateRow[] =>
    code.startsWith('M.')
      ? [[typed(code), 'math', gradesOf(grade), 'other', oneLine(standard)]]
      : [],
  );
  const wordings = new Map<string, Wording>();
  for (const [, sheetCode = '', course = '', , standard = ''] of high) {
    if (!sheetCode.startsWith('M.')) continue;
    const place = courses[course];
    if (place === undefined) throw new Error(`Unknown course "${course}"`);
    const code = typed(sheetCode);
    const description = oneLine(standard.replace(plusNote, ''));
    const key = `${code}|${description}`;
    const found = wordings.get(key);
    if (found === undefined) wordings.set(key, { code, places: [place], description });
    else found.places.push(place);
  }
  const all = [...wordings.values()];
  const isGeneral = ({ places }: Wording) => places.includes(general);
  const ordered = [...all.filter((w) => !isGeneral(w)), ...all.filter(isGeneral)];
  return [
    ...elementary,
    ...ordered.map(({ code, places, description }): StateRow => [
      code,
      'math',
      places.join(' '),
      'other',
      description,
    ]),
  ];
}

const socialCode = /^((?:SSS|[CEGH])\d\.(K|\d+(?:[–-]\d+)?)\.\s?\d+)\.?\s+(\p{Lu}.*)$/u;

/** The document's paragraphs: a heading for each grade, then its standards. */
export function parseSocialStudies(paragraphs: readonly string[]): StateRow[] {
  const rows: StateRow[] = [];
  let year: string | null = null;
  for (const paragraph of paragraphs.map(oneLine)) {
    if (paragraph.includes('By the end of')) {
      // World, Washington state and United States history each have their middle school year.
      year = /^\((?:World|WA|US)\) By the end of (\d)th/iu.exec(paragraph)?.[1] ?? null;
      continue;
    }
    const found = socialCode.exec(paragraph);
    if (found === null) continue;
    const band = typed(found[2] ?? '');
    const place = band === '6-8' && year !== null ? year : gradesOf(band);
    rows.push([typed(found[1] ?? ''), 'social_studies', place, 'other', found[3] ?? '']);
  }
  return rows;
}
