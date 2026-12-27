import { describe, expect, it } from 'vitest';
import type { CoachRequest } from '@thp/ports';
import { FakeLlmClient, unwrap } from '@thp/testing';
import { scoreCoaching } from './growth-scorecards.ts';
import { ReflectionCoach, coachSystemPrompt, reviewCoaching } from './reflection-coach.ts';

const request: CoachRequest = {
  answers: {
    wentWell: 'The fraction strips hook worked and [student] explained halves to the class.',
    didnt: 'Group work ran long and few students finished the practice.',
    tryNext: 'Shorter group tasks with a timer.',
  },
  focus: 'engagement',
  lesson: {
    subject: 'Math',
    grade: '4',
    standards: [{ code: '4.NF.A.1', description: 'Explain why fractions are equivalent.' }],
  },
  language: 'en',
};

const coaching = {
  strengths: ['Your strips hook made fractions concrete.', 'You let a student explain halves.'],
  strategies: [
    { name: 'Timed group roles', how: 'Give each group a timer and roles so work stays short.' },
    { name: 'Exit ticket', how: 'End with one fraction question to see who finished the idea.' },
  ],
  nextStep: 'Set a five-minute timer for the next group task.',
};

const reply = (value: unknown, stopReason: 'end' | 'max_tokens' = 'end') => ({
  text: typeof value === 'string' ? value : JSON.stringify(value),
  stopReason,
});
const problemOf = (value: unknown) => {
  const reviewed = reviewCoaching(reply(value), request);
  return reviewed.ok ? null : reviewed.error;
};

describe('ReflectionCoach', () => {
  it('sends the answers, focus, lesson and language, and returns the coaching', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(coaching));

    expect(unwrap(await new ReflectionCoach(llm).coach(request))).toEqual(coaching);

    const message = llm.requests[0]?.messages[0];
    const prompt = message?.content ?? '';
    expect(llm.requests[0]?.system).toBe(coachSystemPrompt);
    // Its English words must not be copied into feedback in another language.
    expect(coachSystemPrompt).toContain('"a student" or "students" in the language you write in');
    expect(prompt).toContain('"focus":"student engagement"');
    expect(prompt).toContain('"code":"4.NF.A.1"');
    expect(prompt).toContain('Group work ran long');
    expect(prompt).toContain('Write in English.');
    expect(prompt.startsWith(message?.stablePrefix ?? '')).toBe(true);
    expect(message?.stablePrefix).not.toContain('fraction');
  });

  it('asks again with the problem when a reply cannot be used', async () => {
    const llm = new FakeLlmClient()
      .replyWith(JSON.stringify({ ...coaching, strategies: coaching.strategies.slice(0, 1) }))
      .replyWith(JSON.stringify(coaching));

    unwrap(await new ReflectionCoach(llm).coach(request));

    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('"strategies"');
  });

  it('refuses names in brackets, invented sources and the wrong language', () => {
    expect(problemOf('nope')).toBe('The reply was not one JSON object.');
    expect(problemOf({ ...coaching, nextStep: '' })).toContain('"nextStep"');
    expect(problemOf({ ...coaching, strengths: ['[student] did well.'] })).toContain('a student');
    for (const source of [
      'See https://example.com for more.',
      'Hattie et al. found this works.',
      'A study (2009) shows it.',
      'It raises scores by 30%.',
    ]) {
      expect(problemOf({ ...coaching, nextStep: source })).toContain('Cite no study');
    }
    const spanish = {
      strengths: ['El gancho con tiras de fracciones funcionó muy bien con todo el grupo.'],
      strategies: [
        {
          name: 'Roles con tiempo',
          how: 'Dé a cada grupo un cronómetro y roles para que el trabajo sea corto.',
        },
        {
          name: 'Boleto de salida',
          how: 'Termine con una pregunta de fracciones para ver quién entendió.',
        },
      ],
      nextStep: 'Ponga un cronómetro de cinco minutos en la próxima tarea de grupo.',
    };
    expect(problemOf(spanish)).toContain('English');
    expect(reviewCoaching(reply(coaching, 'max_tokens'), request).ok).toBe(false);
  });

  it('scores coaching for shape, language, relevance and privacy', () => {
    const testCase = { request, mentions: ['timer', 'group'], forbidden: ['Ana'] };
    expect(scoreCoaching(testCase, coaching)).toEqual({
      structure: 1,
      language: 1,
      relevance: 1,
      privacy: 1,
    });
    expect(
      scoreCoaching(testCase, { ...coaching, nextStep: 'Ask Ana to lead the timer.' }).privacy,
    ).toBe(0);
    expect(scoreCoaching(testCase, null)).toEqual({
      structure: 0,
      language: 0,
      relevance: 0,
      privacy: 0,
    });
  });
});
