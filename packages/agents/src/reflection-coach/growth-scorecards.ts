import { reviewCriteria, type Coaching, type ReviewContent } from '@thp/domain';
import type { CoachRequest, ReviewRequest } from '@thp/ports';
import { languageEvidence } from '../drafting/language.ts';
import { reviewWords } from '../material-reviewer/material-reviewer.ts';
import { coachingWords } from './reflection-coach.ts';

const share = (words: string, wanted: readonly string[]): number => {
  if (wanted.length === 0) return 1;
  const lower = words.toLowerCase();
  return wanted.filter((word) => lower.includes(word.toLowerCase())).length / wanted.length;
};

const inLanguage = (words: string, language: string): number => {
  const evidence = languageEvidence(words);
  return evidence.hits === 0 || evidence.language === language ? 1 : 0;
};

export const coachMetrics = ['structure', 'language', 'relevance', 'privacy'] as const;
export type CoachMetric = (typeof coachMetrics)[number];
export type CoachScores = Readonly<Record<CoachMetric, number>>;

/**
 * An eval case: a reflection, words (any language) the coaching should take up from it, and
 * names that must never come back (they were taken out before the request).
 */
export interface CoachCase {
  readonly request: CoachRequest;
  readonly mentions: readonly string[];
  readonly forbidden: readonly string[];
}

/** Coaching came back, in the teacher's language, about what they wrote, and with no names. */
export function scoreCoaching(testCase: CoachCase, coaching: Coaching | null): CoachScores {
  if (coaching === null) return { structure: 0, language: 0, relevance: 0, privacy: 0 };
  const words = coachingWords(coaching);
  const lower = words.toLowerCase();
  return {
    structure: coaching.strategies.length >= 2 && coaching.nextStep !== '' ? 1 : 0,
    language: inLanguage(words, testCase.request.language),
    relevance: share(words, testCase.mentions),
    privacy: testCase.forbidden.some((name) => lower.includes(name.toLowerCase())) ? 0 : 1,
  };
}

export const reviewMetrics = ['structure', 'language', 'relevance', 'actionable'] as const;
export type ReviewMetric = (typeof reviewMetrics)[number];
export type ReviewScores = Readonly<Record<ReviewMetric, number>>;

/** An eval case: a plan, words the review should take up, and criteria the plan clearly lacks. */
export interface ReviewCase {
  readonly request: ReviewRequest;
  readonly mentions: readonly string[];
  /** Criteria a fair review rates "improve" for this plan. */
  readonly weak: readonly string[];
}

/**
 * A review came back with every criterion, in the teacher's language, about this plan, and
 * rating "improve" (with a suggestion) where the plan clearly lacks something.
 */
export function scoreReview(testCase: ReviewCase, review: ReviewContent | null): ReviewScores {
  if (review === null) return { structure: 0, language: 0, relevance: 0, actionable: 0 };
  const words = reviewWords(review);
  const caught = testCase.weak.filter((criterion) =>
    review.items.some(
      (i) => i.criterion === criterion && i.rating === 'improve' && i.suggestion !== null,
    ),
  );
  return {
    structure: review.items.map((i) => i.criterion).join() === reviewCriteria.join() ? 1 : 0,
    language: inLanguage(words, testCase.request.language),
    relevance: share(words, testCase.mentions),
    actionable: testCase.weak.length === 0 ? 1 : caught.length / testCase.weak.length,
  };
}
