import { gradeLevels } from './common-core.ts';
import type { MapBasis } from './curriculum-map.ts';
import type { StandardInfo, StandardsBook } from './standards-list.ts';
import type { StandardsListId } from './standards-list-ids.ts';
import { wholeOf } from './whole-standard.ts';

const grade = String.raw`(?:K|\d{1,2}(?:-\d{1,2})?)`;
const pattern = (text: string) => new RegExp(`^${text}(?![A-Za-z0-9])`, 'u');

/**
 * How each list's codes name a skill apart from the grade: two codes that match the same pattern
 * with the same captured parts are the same skill in different grades. Only where that holds in
 * the documents, checked standard by standard: Texas and Puerto Rico number their math afresh in
 * each grade, and so do Texas and Montana their social studies, so those suggest nothing.
 */
const skillPatterns: Readonly<Partial<Record<StandardsListId, readonly RegExp[]>>> = {
  common_core: [
    // A math topic: NF in 4.NF.A.1.
    pattern(String.raw`CCSS\.Math\.Content\.[K\d]\.([A-Z]+)`),
    // A strand and its number, as in RL.4.1.
    pattern(String.raw`CCSS\.ELA-Literacy\.([A-Z]+)\.${grade}\.(\d+)[a-z]?`),
  ],
  washington: [
    pattern(String.raw`M\.[K\d]\.[A-Z]+\.([A-Z]+)`),
    pattern(String.raw`ELA\.${grade}\.([A-Z]+)\.(\d+)`),
    pattern(String.raw`((?:SSS|[CEGH])\d)\.${grade}`),
  ],
  new_jersey: [
    pattern(String.raw`[K\d]\.([A-Z]+)`),
    pattern(String.raw`(L|RL|RI|W|SL)\.([A-Z]{2})\.${grade}`),
  ],
  puerto_rico: [
    // English, then Spanish: both keep a standard's number from grade to grade.
    pattern(String.raw`${grade}\.(LS|S|R|FS|W|LA)\.(\d+)`),
    pattern(String.raw`${grade}\.(AO|LL|LI|L|E)\.([A-Z]+)\.(\d+)`),
  ],
  // Texas renumbers its reading standards after kindergarten and after grade 5, and moves what
  // is under number 2 every year.
  texas: [
    pattern(String.raw`TEKS\.ELAR\.[1-5]\.(?!2\.)(\d+)\.([A-Z])`),
    pattern(String.raw`TEKS\.ELAR\.[6-8]\.(?!2\.)(\d+)\.([A-Z])`),
  ],
};

/** The skill a code names, whatever its grade; null where the code does not say. */
function skillOf(code: string, list: StandardsListId): string | null {
  for (const [index, skill] of (skillPatterns[list] ?? []).entries()) {
    const found = skill.exec(code);
    if (found !== null) return [index, ...found.slice(1)].join('|');
  }
  return null;
}

/**
 * The standards of the grade before that build up to one, by its code alone: the same reading
 * standard, or the same math topic. None where the codes do not make the link clear. They are
 * suggestions: the teacher decides which ones matter.
 */
export function earlierSkills(
  code: string,
  basis: MapBasis,
  book: StandardsBook,
): readonly StandardInfo[] {
  const skill = skillOf(code, basis.standardsList);
  if (skill === null) return [];
  const before = gradeLevels.slice(0, gradeLevels.indexOf(basis.grade)).reverse();
  for (const level of before) {
    const listed = book.lists[basis.standardsList]?.codesFor(basis.subject, level) ?? [];
    const codes = new Set(listed.map((standard) => standard.code));
    // A standard for several grades (9-10): the grade before is the one before them all.
    if (codes.has(code)) continue;
    const same = [...codes].filter((one) => skillOf(one, basis.standardsList) === skill);
    return [...new Set(same.map((one) => wholeOf(one, codes)))].map(book.describe);
  }
  return [];
}

/** Whether a map's codes can point to earlier standards at all. */
export const linksEarlierSkills = (basis: MapBasis, codes: readonly string[]): boolean =>
  codes.some((code) => skillOf(code, basis.standardsList) !== null);
