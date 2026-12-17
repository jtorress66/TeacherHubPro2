import { describe, expect, it } from 'vitest';
import type { FamilyCardContent } from '@thp/domain';
import { scoreFamilyCard, type FamilyCardCase } from './family-card-scorecard.ts';

const testCase: FamilyCardCase = {
  request: {
    standard: { code: 'CCSS.Math.Content.4.NF.A.2', description: 'Compare fractions.' },
    subject: 'Math',
    grade: '4',
    language: 'en',
  },
  mentions: ['fraction', 'bigger'],
};
const card = (meaning: string): FamilyCardContent => ({
  title: 'Comparing fractions',
  meaning,
  steps: ['Cut a sandwich into 4 and another into 8.'],
  minutes: 10,
});

describe('scoreFamilyCard', () => {
  it('gives full marks to a plain card about the skill, in the teacher’s language', () => {
    expect(scoreFamilyCard(testCase, card('Your child tells which fraction is bigger.'))).toEqual({
      structure: 1,
      language: 1,
      focus: 1,
      plainWords: 1,
    });
  });

  it('scores the share of the skill’s words the card uses', () => {
    expect(scoreFamilyCard(testCase, card('Your child compares pieces.')).focus).toBe(0.5);
  });

  it('marks a card that shows families the standard code', () => {
    expect(
      scoreFamilyCard(testCase, card('This is CCSS.Math.Content.4.NF.A.2: bigger fractions.'))
        .plainWords,
    ).toBe(0);
  });

  it('marks a card in another language', () => {
    expect(
      scoreFamilyCard(
        { ...testCase, request: { ...testCase.request, language: 'es' } },
        card('Your child is learning which fraction is bigger and why it matters at home.'),
      ).language,
    ).toBe(0);
  });

  it('scores nothing when no card came back', () => {
    expect(scoreFamilyCard(testCase, null)).toEqual({
      structure: 0,
      language: 0,
      focus: 0,
      plainWords: 0,
    });
  });
});
