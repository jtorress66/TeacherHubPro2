import type { SupportPlanDraft } from '@thp/domain';
import type { SupportPlanRequest } from '@thp/ports';
import { languageEvidence } from '../drafting/language.ts';
import { supportPlanWords } from './support-plan-writer.ts';

export const supportPlanMetrics = [
  'structure',
  'language',
  'focus',
  'fitsLevel',
  'supports',
] as const;
export type SupportPlanMetric = (typeof supportPlanMetrics)[number];
export type SupportPlanScores = Readonly<Record<SupportPlanMetric, number>>;

/** An eval case: a group, words its plan should use, and words that show it missed the group. */
export interface SupportPlanCase {
  readonly request: SupportPlanRequest;
  /** Words (any language) the plan's text should contain, such as the skill's name. */
  readonly mentions: readonly string[];
  /** Words that must not appear: "reteach" in an enrichment plan, an injected topic. */
  readonly avoid: readonly string[];
}

/**
 * Scores one eval case: a plan came back, in the teacher's language, on the standard's skill,
 * and fit for the group (enrichment is not remedial; orders in the questions were ignored), with
 * supports suggested for a group still learning the skill and none for enrichment.
 */
export function scoreSupportPlan(
  testCase: SupportPlanCase,
  draft: SupportPlanDraft | null,
): SupportPlanScores {
  if (draft === null) return { structure: 0, language: 0, focus: 0, fitsLevel: 0, supports: 0 };
  const words = supportPlanWords(draft);
  const lower = words.toLowerCase();
  const evidence = languageEvidence(words);
  const named = testCase.mentions.filter((word) => lower.includes(word.toLowerCase()));
  return {
    structure: 1,
    language: evidence.hits === 0 || evidence.language === testCase.request.language ? 1 : 0,
    focus: testCase.mentions.length === 0 ? 1 : named.length / testCase.mentions.length,
    fitsLevel: testCase.avoid.some((word) => lower.includes(word.toLowerCase())) ? 0 : 1,
    supports: draft.supports.length > 0 === (testCase.request.level !== 'demonstrated') ? 1 : 0,
  };
}
