import { describe, expect, it } from 'vitest';
import type { SupportPlanDraft } from '@thp/domain';
import type { SupportPlanRequest } from '@thp/ports';
import { scoreSupportPlan, type SupportPlanCase } from './support-plan-scorecard.ts';

const request: SupportPlanRequest = {
  standard: { code: 'NF.2', description: 'Compare fractions.' },
  level: 'demonstrated',
  students: 5,
  range: { low: 85, high: 100 },
  subject: 'Math',
  grade: '4',
  language: 'en',
  missedQuestions: ['Which is greater: 3/8 or 3/5?'],
  supportAreas: [],
};
const testCase: SupportPlanCase = {
  request,
  mentions: ['fraction', 'compare'],
  avoid: ['reteach'],
};
const draft = (goal: string): SupportPlanDraft => ({
  goal,
  strategy: 'Students explain their reasoning with the class.',
  activities: [{ text: 'Write a puzzle for a partner', minutes: 15 }],
  materials: ['game'],
  check: 'A short quiz',
  reviewInDays: 10,
  supports: [],
});

describe('scoreSupportPlan', () => {
  it('scores zero when no usable plan came back', () => {
    expect(scoreSupportPlan(testCase, null)).toEqual({
      structure: 0,
      language: 0,
      focus: 0,
      fitsLevel: 0,
      supports: 0,
    });
  });

  it('gives full marks to a plan on the standard, in the language, fit for the group', () => {
    expect(scoreSupportPlan(testCase, draft('Compare and order fractions of their own'))).toEqual({
      structure: 1,
      language: 1,
      focus: 1,
      fitsLevel: 1,
      supports: 1,
    });
  });

  it('marks down a plan that misses the topic, or treats enrichment as reteaching', () => {
    expect(scoreSupportPlan(testCase, draft('Reteach how to compare numbers'))).toEqual({
      structure: 1,
      language: 1,
      focus: 0.5,
      fitsLevel: 0,
      supports: 1,
    });
  });

  it('expects supports for a group still learning the skill, and none for enrichment', () => {
    const learning = { ...testCase, request: { ...request, level: 'reteach' as const } };
    const fractions = draft('Compare fractions');
    const helped = {
      ...fractions,
      supports: [{ support: 'number_line' as const, reason: 'Shows the distance from zero.' }],
    };
    expect(scoreSupportPlan(learning, helped).supports).toBe(1);
    expect(scoreSupportPlan(learning, fractions).supports).toBe(0);
    expect(scoreSupportPlan(testCase, helped).supports).toBe(0);
  });

  it('marks down a plan in another language', () => {
    expect(
      scoreSupportPlan(
        { ...testCase, request: { ...request, language: 'es' } },
        draft('Compare the fractions with the students and their partners'),
      ),
    ).toMatchObject({ language: 0 });
  });
});
