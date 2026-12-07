import type { OutreachDraft, OutreachRequest } from '@thp/ports';
import { languageEvidence } from '../drafting/language.ts';
import { priceProblem } from '../drafting/prices.ts';

export const outreachMetrics = ['structure', 'language', 'grounded', 'brief', 'personal'] as const;
export type OutreachMetric = (typeof outreachMetrics)[number];
export type OutreachScores = Readonly<Record<OutreachMetric, number>>;

/** Words in a letter: Chinese counts characters as words, roughly. */
const wordsIn = (text: string) =>
  text.split(/\s+/u).filter(Boolean).length + (text.match(/\p{Script=Han}/gu) ?? []).length / 2;

/**
 * Scores one eval case: a letter in the lead's language, with only catalog prices (each with its
 * $ sign), at most about 150 words, that greets the person by name and names their organization.
 */
export function scoreOutreach(
  request: OutreachRequest,
  draft: OutreachDraft | null,
): OutreachScores {
  if (draft === null) return { structure: 0, language: 0, grounded: 0, brief: 0, personal: 0 };
  const evidence = languageEvidence(draft.body);
  const named = draft.body.includes(request.firstName);
  const organization =
    request.organization === null ||
    `${draft.subject} ${draft.body}`.includes(request.organization);
  return {
    structure: 1,
    language: evidence.hits === 0 || evidence.language === request.language ? 1 : 0,
    grounded: priceProblem(`${draft.subject} ${draft.body}`, request.facts) === null ? 1 : 0,
    brief: wordsIn(draft.body) <= 170 ? 1 : 0,
    personal: named && organization ? 1 : 0,
  };
}
