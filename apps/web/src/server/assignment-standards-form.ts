/** Which rule a refused list of standards broke, as the page names it. */
export type StandardsProblem = 'tooLong' | 'tooMany';

const problems: Readonly<Record<string, StandardsProblem>> = {
  too_long: 'tooLong',
  out_of_range: 'tooMany',
};

const texts = (data: FormData, key: string): string[] =>
  data.getAll(key).filter((value): value is string => typeof value === 'string');

/**
 * The assignment's standards after the teacher's change: the ones it had, without a removed
 * one, then any typed or suggested codes. Repeats and spaces are tidied by the domain.
 */
export function nextStandards(data: FormData): string[] {
  const removed = new Set(texts(data, 'remove'));
  const kept = texts(data, 'standards').filter((code) => !removed.has(code));
  const added = texts(data, 'add').flatMap((value) => value.split(/[\s,;]+/u));
  return [...kept, ...added].filter((code) => code !== '');
}

const typedCodes = (values: readonly string[]): string[] =>
  values.flatMap((value) => value.split(/[\s,;]+/u)).filter((code) => code !== '');

/**
 * The standards of each question on the "standards for each question" form: the ticked codes,
 * then any typed ones. A question with nothing ticked or typed is cleared.
 */
export function questionTags(data: FormData): Record<string, string[]> {
  return Object.fromEntries(
    texts(data, 'question').map((id) => [
      id,
      [...texts(data, `tag.${id}`), ...typedCodes(texts(data, `typed.${id}`))],
    ]),
  );
}

export const standardsProblem = (code: string | undefined): StandardsProblem | null =>
  code === undefined ? null : (problems[code] ?? null);

/** Which rule refused question tags broke, as the page names it. */
export type QuestionTagsProblem = 'tooMany' | 'invalid';

const tagProblems: Readonly<Record<string, QuestionTagsProblem>> = {
  out_of_range: 'tooMany',
  too_long: 'invalid',
  invalid_format: 'invalid',
};

export const questionTagsProblem = (code: string | undefined): QuestionTagsProblem | null =>
  code === undefined ? null : (tagProblems[code] ?? null);
