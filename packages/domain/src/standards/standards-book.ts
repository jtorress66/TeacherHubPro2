import type { OwnStandard, SchoolStandards } from './school-standards.ts';
import {
  bookOf,
  officialStandards,
  type ListedStandard,
  type StandardsBook,
  type StandardsList,
} from './standards-list.ts';

const listed = ({ code, description, category }: OwnStandard): ListedStandard => ({
  code,
  description,
  domain: category ?? 'other',
});

const minShapeLength = 5;

/**
 * How codes like this one are written, as a pattern: "REL.3.1" gives letters, a number and a
 * number. Null for one too plain to tell from ordinary words and numbers ("A", "12", "3.1").
 */
function shapeOf(code: string): string | null {
  const clear =
    code.length >= minShapeLength &&
    /[.\-_/]/u.test(code) &&
    /\p{L}/u.test(code) &&
    /\d/u.test(code);
  if (!clear) return null;
  return code.replace(/\p{Lu}+|\p{Ll}+|\d+|[^\p{L}\d]/gu, (part) => {
    if (/^\d/u.test(part)) return '\\d+';
    if (/^\p{Lu}/u.test(part)) return '\\p{Lu}+';
    if (/^\p{Ll}/u.test(part)) return '\\p{Ll}+';
    return `\\u{${(part.codePointAt(0) ?? 0).toString(16)}}`;
  });
}

function patternOf(standards: readonly OwnStandard[]): RegExp {
  const shapes = [...new Set(standards.map(({ code }) => shapeOf(code)))].filter(
    (shape) => shape !== null,
  );
  if (shapes.length === 0) return /(?!)/gu;
  // Longer shapes first, so a code is never cut short.
  const choices = shapes.sort((a, b) => b.length - a.length).join('|');
  return new RegExp(`(?<![\\p{L}\\d.])(?:${choices})(?![\\p{L}\\d]|\\.[\\p{L}\\d])`, 'gu');
}

/** English is one subject here, whichever name a form or a school uses for it. */
const oneName = (subject: string): string => (subject === 'english_language' ? 'ela' : subject);

/** A school's own list, working as the official ones do. */
export function ownList({ name, standards }: SchoolStandards): StandardsList {
  const byCode = new Map(standards.map((standard) => [standard.code, standard]));
  const codesFor: StandardsList['codesFor'] = (subject, grade) =>
    standards
      .filter((s) => oneName(s.subject) === oneName(subject) && s.grades.includes(grade))
      .map(listed);
  return {
    name,
    codesFor,
    coursesFor: () => [],
    find: (code) => {
      const standard = byCode.get(code);
      return standard === undefined ? null : listed(standard);
    },
    placeFor: (subject, grade) =>
      codesFor(subject, grade).length === 0 ? null : { subject: oneName(subject), grade },
    placesOf: (code) => {
      const standard = byCode.get(code);
      return (standard?.grades ?? []).map((grade) => ({
        subject: oneName(standard?.subject ?? ''),
        grade,
      }));
    },
    codePattern: patternOf(standards),
  };
}

/** The standards a school works with: the official lists and its own, whose words come first. */
export const standardsBook = (own: SchoolStandards | null): StandardsBook =>
  own === null ? officialStandards : bookOf({ ...officialStandards.lists, own: ownList(own) });
