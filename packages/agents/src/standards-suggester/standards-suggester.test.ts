import { describe, expect, it } from 'vitest';
import type { QuestionId } from '@thp/domain';
import type { StandardsRequest } from '@thp/ports';
import { FakeLlmClient, unwrap } from '@thp/testing';
import {
  reviewStandardSuggestions,
  StandardsSuggester,
  standardsSystemPrompt,
} from './standards-suggester.ts';

const q1 = 'q1' as QuestionId;
const q2 = 'q2' as QuestionId;
const request: StandardsRequest = {
  title: 'Fractions quiz',
  standards: [
    { code: '4.NF.A.1', description: 'Explain why a fraction a/b is equivalent to a fraction.' },
    { code: 'MY.CODE.1', description: null },
  ],
  questions: [
    { id: q1, type: 'multiple_choice', prompt: 'Which equals 1/2?', options: ['2/4', '1/3'] },
    { id: q2, type: 'short_answer', prompt: 'What is your favourite fruit?', options: [] },
  ],
};

const good = JSON.stringify({
  questions: [
    { id: 'q1', codes: ['4.NF.A.1'] },
    { id: 'q2', codes: [] },
  ],
});

const reply = (text: string, stopReason: 'end' | 'max_tokens' = 'end') => ({ text, stopReason });
const problemOf = (text: string, stopReason: 'end' | 'max_tokens' = 'end') => {
  const reviewed = reviewStandardSuggestions(reply(text, stopReason), request);
  return reviewed.ok ? null : reviewed.error;
};
const withQuestions = (questions: unknown) => JSON.stringify({ questions });

describe('StandardsSuggester', () => {
  it('sends the questions and the assignment’s standards, and returns a suggestion per question', async () => {
    const llm = new FakeLlmClient().replyWith(good);

    const suggestions = unwrap(await new StandardsSuggester(llm).suggest(request));

    expect(suggestions).toEqual([
      { questionId: q1, codes: ['4.NF.A.1'] },
      { questionId: q2, codes: [] },
    ]);
    const [sent] = llm.requests;
    const message = sent?.messages[0];
    const prompt = message?.content ?? '';
    expect(sent?.system).toBe(standardsSystemPrompt);
    expect(prompt).toContain('"code":"4.NF.A.1"');
    expect(prompt).toContain('"prompt":"Which equals 1/2?"');
    // The fixed instructions go first, so they can be cached; the assignment itself does not.
    expect(message?.stablePrefix).toBeDefined();
    expect(message?.stablePrefix).not.toContain('Fractions');
    expect(prompt.startsWith(message?.stablePrefix ?? '-')).toBe(true);
  });

  it('asks again with the problem, then gives up', async () => {
    const llm = new FakeLlmClient().replyWith('{}').replyWith('not json');

    expect(await new StandardsSuggester(llm).suggest(request)).toEqual({
      ok: false,
      error: { code: 'invalid_output' },
    });
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('could not be used');
  });
});

describe('reviewing the AI’s suggestions', () => {
  it('refuses a reply that was cut off, or is not the asked shape', () => {
    expect(problemOf(good, 'max_tokens')).toMatch(/cut off/u);
    expect(problemOf('{"questions": "all"}')).toMatch(/JSON object/u);
  });

  it('needs every question once, and no other', () => {
    expect(problemOf(withQuestions([{ id: 'q1', codes: [] }]))).toMatch(/q2/u);
    expect(
      problemOf(
        withQuestions([
          { id: 'q1', codes: [] },
          { id: 'q1', codes: [] },
          { id: 'q2', codes: [] },
        ]),
      ),
    ).toMatch(/once/u);
    expect(
      problemOf(
        withQuestions([
          { id: 'q1', codes: [] },
          { id: 'q2', codes: [] },
          { id: 'q7', codes: [] },
        ]),
      ),
    ).toMatch(/q7/u);
  });

  it('accepts only the assignment’s own codes, at most five, each once', () => {
    expect(
      problemOf(
        withQuestions([
          { id: 'q1', codes: ['4.NF.A.2'] },
          { id: 'q2', codes: [] },
        ]),
      ),
    ).toMatch(/4\.NF\.A\.2/u);
    expect(
      problemOf(
        withQuestions([
          { id: 'q1', codes: ['4.NF.A.1', '4.NF.A.1'] },
          { id: 'q2', codes: [] },
        ]),
      ),
    ).toMatch(/once/u);
    expect(
      problemOf(
        withQuestions([
          { id: 'q1', codes: 'MY.CODE.1' },
          { id: 'q2', codes: [] },
        ]),
      ),
    ).toMatch(/list/u);
  });
});
