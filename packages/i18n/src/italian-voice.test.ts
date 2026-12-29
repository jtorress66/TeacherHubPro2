import { describe, expect, it } from 'vitest';
import { it as italian } from './catalogs/it.ts';

// Italian speaks to teachers, schools, parents and visitors as "Lei", and to students as "tu".
// Short button names ("Salva", "Scegli un piano") keep the plain form every Italian program uses.

const linesOf = (value: unknown, path = ''): { path: string; text: string }[] =>
  typeof value === 'string'
    ? [{ path, text: value }]
    : typeof value === 'object' && value !== null
      ? Object.entries(value).flatMap(([key, inner]) =>
          linesOf(inner, path === '' ? key : `${path}.${key}`),
        )
      : [];

/** What students read: their pages, games, lessons, study helper and sample questions. */
const forStudents: readonly RegExp[] = [
  /^(?:student|play|gamePlay|lessons)\./u,
  /^skills\.(?:helper|speak|tools|breakTime|practiceOnly|projectYourSteps|projectHowGraded)/u,
  /^learning\.(?:your|check|score)/u,
  /^courses\.student\./u,
  /^lti\.(?:student|askTeacher)/u,
  /^(?:consent\.studentBlocked|errors\.already_submitted|errors\.name_taken|sample\.game5)$/u,
];

/** A button's or page's name quoted in a sentence keeps its own words. */
const withoutQuotes = (text: string): string => text.replace(/“[^”]*”|«[^»]*»/gu, '');

/** Words that only the informal "tu" or the plural "voi" uses. */
const informal =
  /(?<![\p{L}’'])(?:(?:se|non|ci) sei|tuo|tua|tuoi|tue|tu|te|ti|puoi|hai|vuoi|devi|potrai|potete|avete|volete|voi|vostr[oaie])(?!\p{L})/iu;

/** Orders in the informal form, where a sentence or part of one begins. */
const informalOrder =
  /(?:^|[.!?:;,] (?:poi |oppure |e )?|\n• )(?:scegli|premi|apri|scrivi|leggi|rivedi|aggiungi|chiedi|metti|togli|rispondi|condividi|descrivi|riprova|incolla|spunta)(?!\p{L})/iu;

const isButton = (text: string): boolean =>
  text.split(/\s+/u).length <= 7 && !/[.!?:;]$|\. /u.test(text);

const lines = linesOf(italian).filter(
  ({ path }) => !forStudents.some((section) => section.test(path)),
);

describe('the Italian voice', () => {
  it('never says "tu" or "voi" to teachers, schools, parents or visitors', () => {
    expect(lines.filter(({ text }) => informal.test(withoutQuotes(text)))).toEqual([]);
  });

  it('gives instructions as "Lei", except on short buttons', () => {
    expect(
      lines.filter(({ text }) => !isButton(text) && informalOrder.test(withoutQuotes(text))),
    ).toEqual([]);
  });

  it('writes the formal "Lei" with a capital letter', () => {
    expect(lines.filter(({ text }) => /decide lei|per lei[.,]|solo lei/u.test(text))).toEqual([]);
  });

  it('says "tu" to students', () => {
    const students = linesOf(italian).filter(({ path }) => /^(?:student|play)\./u.test(path));
    expect(students.some(({ text }) => informal.test(text))).toBe(true);
  });
});
