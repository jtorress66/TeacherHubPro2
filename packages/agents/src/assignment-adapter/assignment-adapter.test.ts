import { describe, expect, it } from 'vitest';
import type { QuestionId } from '@thp/domain';
import type { AdaptationRequest } from '@thp/ports';
import { FakeLlmClient } from '@thp/testing';
import { supportGuidance } from '../drafting/supports.ts';
import { AssignmentAdapter, adapterSystemPrompt, reviewAdaptation } from './assignment-adapter.ts';

const request: AdaptationRequest = {
  title: 'Planets',
  areas: ['reading', 'attention'],
  language: 'en',
  text: {
    instructions: 'Answer every question.',
    questions: [
      {
        id: 'q1' as QuestionId,
        type: 'multiple_choice',
        prompt: 'Which planet is closest to the Sun?',
        instructions: null,
        options: ['Mercury', 'Venus', 'Mars'],
      },
      {
        id: 'q3' as QuestionId,
        type: 'short_answer',
        prompt: 'Why do we have day and night?',
        instructions: null,
        options: [],
      },
    ],
  },
};

const good = {
  instructions: '1. [ ] Read each question.\n2. [ ] Answer it.',
  questions: [
    {
      id: 'q1',
      prompt: 'Which **planet** is closest to the Sun?',
      instructions: 'Pick one answer.',
      options: ['Mercury', 'Venus', 'Mars'],
    },
    {
      id: 'q3',
      prompt: 'Why do we have **day** and **night**?',
      instructions: 'Start with: We have day and night because…',
      options: [],
    },
  ],
};
const reply = (value: unknown) => JSON.stringify(value);
const review = (value: unknown) =>
  reviewAdaptation({ text: reply(value), stopReason: 'end' }, request);

describe('the assignment adapter', () => {
  it('sends the wording and the areas’ guidance only, with fixed rules first', async () => {
    const llm = new FakeLlmClient().replyWith(reply(good));
    const result = await new AssignmentAdapter(llm).adapt(request);

    expect(result).toEqual({ ok: true, value: good });
    const [sent] = llm.requests;
    expect(sent?.system).toBe(adapterSystemPrompt);
    expect(adapterSystemPrompt).toContain('never easier to pass');
    expect(adapterSystemPrompt).toContain('Never name, mention or hint at');
    const prompt = sent?.messages[0];
    expect(prompt?.stablePrefix).toContain(supportGuidance(['reading', 'attention']));
    expect(prompt?.stablePrefix).not.toContain('Planets');
    expect(prompt?.content).toContain('Which planet is closest to the Sun?');
    expect(prompt?.content).toContain('"Planets"');
  });

  it('accepts a version that keeps every question and choice in place', () => {
    expect(review(good)).toEqual({ ok: true, value: good });
  });

  it('asks again, saying why, when the reply changes the questions or choices', () => {
    expect(review({ ...good, questions: [good.questions[0]] })).toEqual({
      ok: false,
      error: expect.stringContaining('every question') as string,
    });
    const fewer = { ...good.questions[0], options: ['Mercury', 'Venus'] };
    expect(review({ ...good, questions: [fewer, good.questions[1]] })).toEqual({
      ok: false,
      error: expect.stringContaining('same number of choices') as string,
    });
  });

  it('reads blank instructions as none, and asks again for a missing prompt or choice', () => {
    const [first, second] = good.questions;
    expect(
      review({
        questions: [
          { ...first, instructions: '  ' },
          { ...second, instructions: undefined },
        ],
      }),
    ).toEqual({
      ok: true,
      value: {
        instructions: null,
        questions: [
          { ...first, instructions: null },
          { ...second, instructions: null },
        ],
      },
    });
    expect(review({ ...good, questions: [{ ...first, prompt: 7 }, second] })).toEqual({
      ok: false,
      error: expect.stringContaining('needs a prompt') as string,
    });
    expect(
      review({ ...good, questions: [{ ...first, options: ['Mercury', 3, 'Mars'] }, second] }),
    ).toEqual({ ok: false, error: expect.stringContaining('needs a prompt') as string });
    expect(review({ ...good, questions: [{ ...first, options: 'Mercury' }, second] })).toEqual({
      ok: false,
      error: expect.stringContaining('same number of choices') as string,
    });
  });

  it('sends no support guidance when no area is chosen', async () => {
    const llm = new FakeLlmClient().replyWith(reply(good));
    await new AssignmentAdapter(llm).adapt({ ...request, areas: [] });
    expect(llm.requests[0]?.messages[0]?.stablePrefix).not.toContain('Learning supports');
  });

  it('asks again when the reply names a condition', () => {
    expect(review({ ...good, instructions: 'For students with dyslexia: read slowly.' })).toEqual({
      ok: false,
      error: expect.stringContaining('condition') as string,
    });
  });

  it('asks again when the reply is not the JSON asked for, or was cut off', () => {
    expect(reviewAdaptation({ text: 'Sure!', stopReason: 'end' }, request).ok).toBe(false);
    expect(reviewAdaptation({ text: reply(good), stopReason: 'max_tokens' }, request).ok).toBe(
      false,
    );
  });

  it('gives up with invalid_output after the retries fail', async () => {
    const llm = new FakeLlmClient();
    for (let n = 0; n < 4; n += 1) llm.replyWith('not json');
    const result = await new AssignmentAdapter(llm).adapt(request);
    expect(result).toEqual({ ok: false, error: { code: 'invalid_output' } });
  });
});
