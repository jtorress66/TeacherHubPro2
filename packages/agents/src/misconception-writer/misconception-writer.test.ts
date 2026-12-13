import { describe, expect, it } from 'vitest';
import type { MisconceptionRequest } from '@thp/ports';
import { FakeLlmClient, unwrap } from '@thp/testing';
import {
  MisconceptionWriter,
  misconceptionSystemPrompt,
  reviewMisconceptions,
} from './misconception-writer.ts';

const request: MisconceptionRequest = {
  language: 'es',
  title: 'Los sustantivos',
  studentCount: 3,
  slides: [
    {
      slide: 2,
      title: 'Comprobación',
      kind: 'quick_check',
      prompt: '¿Qué palabra es un sustantivo?',
      options: ['A. correr', 'B. niña'],
      rightAnswer: 'B. niña',
      answers: [
        { student: 1, answer: 'B. niña' },
        { student: 2, answer: 'A. correr' },
        { student: 3, answer: 'A. correr' },
      ],
    },
    {
      slide: 4,
      title: 'Dibujo',
      kind: 'draw',
      prompt: 'Dibuja un sustantivo.',
      answers: [],
      drawings: 2,
    },
  ],
};

const misunderstanding = {
  slide: 2,
  idea: 'Algunos estudiantes creen que una acción como correr es un sustantivo.',
  evidence: 'Dos de los tres estudiantes eligieron “correr”, que es un verbo.',
  reteach: 'Compara pares como “la niña” y “correr” y pregunta cuál nombra una persona o cosa.',
  students: [2, 3],
};

const good = JSON.stringify({
  misunderstandings: [misunderstanding],
  strengths: ['La mayoría participó en todas las actividades de la clase.'],
});

const reply = (text: string, stopReason: 'end' | 'max_tokens' = 'end') => ({ text, stopReason });
const withOne = (changes: Record<string, unknown>) =>
  reply(
    JSON.stringify({ misunderstandings: [{ ...misunderstanding, ...changes }], strengths: [] }),
  );
const problemOf = (text: ReturnType<typeof reply>) => {
  const reviewed = reviewMisconceptions(text, request);
  return reviewed.ok ? null : reviewed.error;
};

describe('MisconceptionWriter', () => {
  it('sends the anonymous answers, the prompts and right answers in the lesson’s language, and nothing else', async () => {
    const llm = new FakeLlmClient().replyWith(good);
    const summary = unwrap(await new MisconceptionWriter(llm).summarize(request));

    expect(summary).toEqual({
      misunderstandings: [misunderstanding],
      strengths: ['La mayoría participó en todas las actividades de la clase.'],
    });
    const [sent] = llm.requests;
    const message = sent?.messages[0];
    const prompt = message?.content ?? '';
    expect(sent?.system).toBe(misconceptionSystemPrompt);
    expect(prompt).toContain('Write in Spanish (español).');
    expect(prompt).toContain('"rightAnswer":"B. niña"');
    expect(prompt).toContain('{"student":2,"answer":"A. correr"}');
    expect(prompt).toContain('"drawings":2');
    // The fixed instructions go first, so they can be cached; the lesson itself does not.
    expect(message?.stablePrefix).toBeDefined();
    expect(message?.stablePrefix).not.toContain('sustantivo');
    expect(prompt.startsWith(message?.stablePrefix ?? '-')).toBe(true);
  });

  it('accepts a class with nothing misunderstood', () => {
    expect(
      reviewMisconceptions(reply('{"misunderstandings": [], "strengths": []}'), request),
    ).toEqual({ ok: true, value: { misunderstandings: [], strengths: [] } });
  });

  it('asks again with the problem, then gives up', async () => {
    const llm = new FakeLlmClient().replyWith('{}').replyWith('not json');
    expect(await new MisconceptionWriter(llm).summarize(request)).toEqual({
      ok: false,
      error: { code: 'invalid_output' },
    });
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('could not be used');
  });
});

describe('reviewing the AI’s summary', () => {
  it('refuses a reply that was cut off, or is not the asked shape', () => {
    expect(problemOf(reply(good, 'max_tokens'))).toMatch(/cut off/u);
    expect(problemOf(reply('{"misunderstandings": "none"}'))).toMatch(/JSON object/u);
  });

  it('refuses a slide that had no answers sent', () => {
    expect(problemOf(withOne({ slide: 3 }))).toMatch(/slide 3/u);
  });

  it('refuses students who did not answer that slide', () => {
    expect(problemOf(withOne({ students: [2, 7] }))).toMatch(/student 7/u);
    expect(problemOf(withOne({ students: [2, 2] }))).toMatch(/once/u);
  });

  it('refuses empty, overlong or placeholder texts', () => {
    expect(problemOf(withOne({ idea: '' }))).toMatch(/idea/u);
    expect(problemOf(withOne({ reteach: 'x'.repeat(401) }))).toMatch(/reteach/u);
    expect(problemOf(withOne({ evidence: 'TBD' }))).toMatch(/evidence/u);
  });

  it('keeps students out of the texts: their numbers belong in the list only', () => {
    expect(problemOf(withOne({ evidence: 'Student 2 y Student 3 eligieron correr.' }))).toMatch(
      /numbers/u,
    );
  });

  it('refuses too many points', () => {
    const many = Array.from({ length: 6 }, () => misunderstanding);
    expect(problemOf(reply(JSON.stringify({ misunderstandings: many, strengths: [] })))).toMatch(
      /at most 5/u,
    );
    expect(
      problemOf(reply(JSON.stringify({ misunderstandings: [], strengths: ['a', 'b', 'c', 'd'] }))),
    ).toMatch(/at most 3/u);
  });

  it('refuses a summary in another language than the lesson’s', () => {
    const english = {
      ...misunderstanding,
      idea: 'Some students think that an action is a noun.',
      evidence: 'Two of the three students chose the verb, which is not a noun.',
      reteach: 'Compare the pairs and ask which one names a person or a thing.',
    };
    expect(
      problemOf(reply(JSON.stringify({ misunderstandings: [english], strengths: [] }))),
    ).toMatch(/Spanish/u);
  });
});
