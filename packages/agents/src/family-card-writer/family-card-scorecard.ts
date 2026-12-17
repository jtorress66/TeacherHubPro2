import type { FamilyCardContent } from '@thp/domain';
import type { FamilyCardRequest } from '@thp/ports';
import { languageEvidence } from '../drafting/language.ts';
import { familyCardWords } from './family-card-writer.ts';

export const familyCardMetrics = ['structure', 'language', 'focus', 'plainWords'] as const;
export type FamilyCardMetric = (typeof familyCardMetrics)[number];
export type FamilyCardScores = Readonly<Record<FamilyCardMetric, number>>;

/** An eval case: a standard, and words (any language) its card should use. */
export interface FamilyCardCase {
  readonly request: FamilyCardRequest;
  readonly mentions: readonly string[];
}

/**
 * Scores one eval case: a card came back, in the teacher's language, about the standard's skill,
 * in plain words (the standard's code is for teachers, not families).
 */
export function scoreFamilyCard(
  testCase: FamilyCardCase,
  card: FamilyCardContent | null,
): FamilyCardScores {
  if (card === null) return { structure: 0, language: 0, focus: 0, plainWords: 0 };
  const words = familyCardWords(card);
  const lower = words.toLowerCase();
  const evidence = languageEvidence(words);
  const named = testCase.mentions.filter((word) => lower.includes(word.toLowerCase()));
  return {
    structure: 1,
    language: evidence.hits === 0 || evidence.language === testCase.request.language ? 1 : 0,
    focus: testCase.mentions.length === 0 ? 1 : named.length / testCase.mentions.length,
    plainWords: words.includes(testCase.request.standard.code) ? 0 : 1,
  };
}
