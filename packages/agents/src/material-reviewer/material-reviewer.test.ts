import { describe, expect, it } from 'vitest';
import { reviewCriteria } from '@thp/domain';
import type { ReviewRequest } from '@thp/ports';
import { FakeLlmClient, unwrap } from '@thp/testing';
import { scoreReview } from '../reflection-coach/growth-scorecards.ts';
import { MaterialReviewer, reviewMaterial, reviewSystemPrompt } from './material-reviewer.ts';

const request: ReviewRequest = {
  plan: {
    kind: 'conversational_english',
    subject: 'Math',
    topic: 'Equivalent fractions',
    learningObjectives: 'Students explain why 1/2 and 2/4 are equal using 4.NF.A.1.',
    materials: 'Fraction strips',
    hook: 'Share a pizza',
    learningGoal: null,
    closure: null,
    notes: '[student] will help hand out strips.',
  },
  subject: 'Math',
  grade: '4',
  language: 'en',
};

const items = reviewCriteria.map((criterion) => ({
  criterion,
  rating: criterion === 'checks' ? 'improve' : 'strong',
  note: `The plan handles ${criterion} with fraction strips.`,
  suggestion: criterion === 'checks' ? 'Add a thumbs-up check after the strips.' : null,
}));
const review = { summary: 'A clear fractions lesson with a good hook.', items };

const reply = (value: unknown, stopReason: 'end' | 'max_tokens' = 'end') => ({
  text: typeof value === 'string' ? value : JSON.stringify(value),
  stopReason,
});
const problemOf = (value: unknown) => {
  const reviewed = reviewMaterial(reply(value), request);
  return reviewed.ok ? null : reviewed.error;
};

describe('MaterialReviewer', () => {
  it('sends the plan, class and language, and returns the review in checklist order', async () => {
    const llm = new FakeLlmClient().replyWith(
      JSON.stringify({ ...review, items: [...items].reverse() }),
    );

    const result = unwrap(await new MaterialReviewer(llm).review(request));

    expect(result.items.map((i) => i.criterion)).toEqual([...reviewCriteria]);
    const message = llm.requests[0]?.messages[0];
    const prompt = message?.content ?? '';
    expect(llm.requests[0]?.system).toBe(reviewSystemPrompt);
    // Its English words must not be copied into feedback in another language.
    expect(reviewSystemPrompt).toContain('"a student" or "students" in the language you write in');
    expect(prompt).toContain('Equivalent fractions');
    expect(prompt).toContain('"grade":"4"');
    expect(prompt).toContain('Write in English.');
    expect(prompt.startsWith(message?.stablePrefix ?? '')).toBe(true);
    expect(message?.stablePrefix).not.toContain('fraction');
  });

  it('refuses a missing criterion, an "improve" without a suggestion, or invented codes', () => {
    expect(problemOf({ ...review, items: items.slice(1) })).toContain('exactly one item');
    expect(
      problemOf({ ...review, items: items.map((i) => ({ ...i, suggestion: null })) }),
    ).toContain('suggestion');
    expect(problemOf({ ...review, summary: 'It also meets 5.NF.B.3.' })).toContain('standard code');
    expect(problemOf({ ...review, summary: 'It meets 4.NF.A.1 well.' })).toBeNull();
    expect(problemOf({ ...review, summary: 'See www.example.org.' })).toContain('Cite no');
    expect(problemOf({ ...review, summary: '[student] helps.' })).toContain('a student');
    expect(reviewMaterial(reply(review, 'max_tokens'), request).ok).toBe(false);
  });

  it('scores a review for shape, language, relevance and catching what is missing', () => {
    const testCase = { request, mentions: ['strips'], weak: ['checks'] };
    expect(scoreReview(testCase, unwrap(reviewMaterial(reply(review), request)))).toEqual({
      structure: 1,
      language: 1,
      relevance: 1,
      actionable: 1,
    });
    expect(
      scoreReview(
        { ...testCase, weak: ['checks', 'differentiation'] },
        unwrap(reviewMaterial(reply(review), request)),
      ).actionable,
    ).toBe(0.5);
    expect(scoreReview(testCase, null).structure).toBe(0);
  });
});
