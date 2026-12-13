import { describe, expect, it } from 'vitest';
import type { MisconceptionRequest } from '@thp/ports';
import { unwrap } from '../unwrap.ts';
import { FakeMisconceptionWriter } from './misconceptions.ts';

const request: MisconceptionRequest = {
  language: 'en',
  title: 'Nouns',
  studentCount: 2,
  slides: [
    {
      slide: 2,
      title: 'Check',
      kind: 'quick_check',
      prompt: 'Which word is a noun?',
      options: ['A. run', 'B. girl'],
      rightAnswer: 'B. girl',
      answers: [
        { student: 1, answer: 'B. girl' },
        { student: 2, answer: 'A. run' },
      ],
    },
  ],
};

describe('FakeMisconceptionWriter', () => {
  it('flags the first slide for the students who answered it, and records the request', async () => {
    const writer = new FakeMisconceptionWriter();
    expect(unwrap(await writer.summarize(request))).toEqual({
      misunderstandings: [
        {
          slide: 2,
          idea: 'Some students mixed up “Which word is a noun?”.',
          evidence: 'Answers differed on slide 2.',
          reteach: 'Go over slide 2 again with a new example.',
          students: [1, 2],
        },
      ],
      strengths: ['Everyone took part.'],
    });
    expect(writer.requests).toEqual([request]);
  });

  it('finds nothing to flag in a lesson without answers', async () => {
    expect(
      unwrap(await new FakeMisconceptionWriter().summarize({ ...request, slides: [] })),
    ).toEqual({ misunderstandings: [], strengths: ['Everyone took part.'] });
  });

  it('can fail like the model would', async () => {
    expect(await new FakeMisconceptionWriter('invalid_output').summarize(request)).toEqual({
      ok: false,
      error: { code: 'invalid_output' },
    });
  });
});
