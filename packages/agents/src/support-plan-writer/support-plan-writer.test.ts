import { describe, expect, it } from 'vitest';
import type { SupportPlanRequest } from '@thp/ports';
import { FakeLlmClient, unwrap } from '@thp/testing';
import {
  reviewSupportPlan,
  SupportPlanWriter,
  supportPlanSystemPrompt,
} from './support-plan-writer.ts';

const request: SupportPlanRequest = {
  standard: {
    code: 'CCSS.Math.Content.4.NF.A.2',
    description: 'Compare two fractions with different numerators and different denominators.',
  },
  level: 'reteach',
  students: 4,
  range: { low: 40, high: 65 },
  subject: 'Math',
  grade: '4',
  language: 'en',
  missedQuestions: ['Which is greater: 3/8 or 3/5?'],
};

const plan = {
  standard: 'CCSS.Math.Content.4.NF.A.2',
  goal: 'Compare two fractions with different denominators using benchmarks.',
  strategy:
    'Start with fraction strips so the students see the size of each piece, then compare each fraction with 1/2.',
  activities: [
    { text: 'Build 3/8 and 3/5 with strips and compare the lengths.', minutes: 10 },
    { text: 'Sort fraction cards into less than, equal to and more than 1/2.', minutes: 15 },
  ],
  materials: ['worksheet', 'quiz'],
  check: 'A 5-question quiz on comparing fractions with different denominators.',
  reviewInDays: 10,
};

const reply = (value: unknown, stopReason: 'end' | 'max_tokens' = 'end') => ({
  text: typeof value === 'string' ? value : JSON.stringify(value),
  stopReason,
});
const problemOf = (value: unknown, stopReason: 'end' | 'max_tokens' = 'end', req = request) => {
  const reviewed = reviewSupportPlan(reply(value, stopReason), req);
  return reviewed.ok ? null : reviewed.error;
};

describe('SupportPlanWriter', () => {
  it('sends the group without anyone in it, and returns the plan', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(plan));

    const draft = unwrap(await new SupportPlanWriter(llm).write(request));

    expect(draft).toEqual({
      goal: plan.goal,
      strategy: plan.strategy,
      activities: plan.activities,
      materials: ['worksheet', 'quiz'],
      check: plan.check,
      reviewInDays: 10,
    });
    const [sent] = llm.requests;
    const message = sent?.messages[0];
    const prompt = message?.content ?? '';
    expect(sent?.system).toBe(supportPlanSystemPrompt);
    expect(prompt).toContain('"code":"CCSS.Math.Content.4.NF.A.2"');
    expect(prompt).toContain('"students":4');
    expect(prompt).toContain('Which is greater: 3/8 or 3/5?');
    expect(prompt).toContain('Write in English.');
    // The fixed instructions go first, so they can be cached; the group itself does not.
    expect(message?.stablePrefix).toBeDefined();
    expect(message?.stablePrefix).not.toContain('4.NF');
    expect(prompt.startsWith(message?.stablePrefix ?? '-')).toBe(true);
  });

  it('asks again with the problem, then gives up', async () => {
    const llm = new FakeLlmClient().replyWith('{}').replyWith('not json');

    expect(await new SupportPlanWriter(llm).write(request)).toEqual({
      ok: false,
      error: { code: 'invalid_output' },
    });
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('could not be used');
  });
});

describe('reviewing the AI’s plan', () => {
  it('refuses a reply that was cut off or is not one JSON object', () => {
    expect(problemOf(plan, 'max_tokens')).toMatch(/cut off/u);
    expect(problemOf('no plan today')).toMatch(/JSON object/u);
  });

  it('needs the plan to be for the group’s own standard', () => {
    expect(problemOf({ ...plan, standard: 'CCSS.Math.Content.4.NF.A.1' })).toMatch(/4\.NF\.A\.2/u);
  });

  it('needs a goal, a strategy and a follow-up check, each short enough', () => {
    expect(problemOf({ ...plan, goal: '' })).toMatch(/"goal"/u);
    expect(problemOf({ ...plan, strategy: 'x'.repeat(1001) })).toMatch(/"strategy"/u);
    expect(problemOf({ ...plan, check: null })).toMatch(/"check"/u);
  });

  it('needs two to four activities of 5 to 60 minutes', () => {
    expect(problemOf({ ...plan, activities: plan.activities.slice(0, 1) })).toMatch(/2 to 4/u);
    expect(
      problemOf({ ...plan, activities: [plan.activities[0], { text: 'Play', minutes: 90 }] }),
    ).toMatch(/minutes/u);
    expect(problemOf({ ...plan, activities: [plan.activities[0], { minutes: 10 }] })).toMatch(
      /"text"/u,
    );
  });

  it('accepts only materials the app can make, each once, and a review in 3 to 30 days', () => {
    expect(problemOf({ ...plan, materials: ['poster'] })).toMatch(/poster/u);
    expect(problemOf({ ...plan, materials: [] })).toMatch(/materials/u);
    expect(problemOf({ ...plan, materials: ['quiz', 'quiz'] })).toMatch(/once/u);
    expect(problemOf({ ...plan, reviewInDays: 60 })).toMatch(/3 to 30/u);
  });

  it('needs the teacher’s language', () => {
    expect(problemOf(plan, 'end', { ...request, language: 'es' })).toMatch(/Spanish/u);
  });
});
