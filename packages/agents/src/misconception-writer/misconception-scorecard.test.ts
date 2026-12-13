import { describe, expect, it } from 'vitest';
import type { MisconceptionSummary } from '@thp/domain';
import type { MisconceptionRequest } from '@thp/ports';
import { scoreMisconceptions } from './misconception-scorecard.ts';

const request: MisconceptionRequest = {
  language: 'en',
  title: 'Nouns',
  studentCount: 4,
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
        { student: 3, answer: 'A. run' },
      ],
    },
    {
      slide: 3,
      title: 'Poll',
      kind: 'poll',
      prompt: 'Do you like grammar?',
      options: ['A. Yes', 'B. No'],
      answers: [{ student: 4, answer: 'B. No' }],
    },
  ],
};

const flagged = (slide: number, students: number[]) => ({
  slide,
  idea: 'Some students think that an action is a noun.',
  evidence: 'Two of the three students chose the verb.',
  reteach: 'Compare a person and an action, and ask which one is a thing.',
  students,
});

describe('scoring a misconception summary', () => {
  it('gives full marks to a grounded summary in the lesson’s language that catches the missed quick check', () => {
    const summary: MisconceptionSummary = {
      misunderstandings: [flagged(2, [2, 3])],
      strengths: ['Most of the class took part in the activities.'],
    };
    expect(scoreMisconceptions(request, summary)).toEqual({
      structure: 1,
      language: 1,
      grounded: 1,
      catches: 1,
    });
  });

  it('marks down a quick check most students missed that the summary leaves out', () => {
    expect(scoreMisconceptions(request, { misunderstandings: [], strengths: [] })).toMatchObject({
      catches: 0,
    });
  });

  it('marks down points about slides or students the answers do not support', () => {
    const summary = { misunderstandings: [flagged(2, [2]), flagged(3, [1])], strengths: [] };
    expect(scoreMisconceptions(request, summary)).toMatchObject({ grounded: 0.5 });
  });

  it('needs nothing caught when every quick check went well', () => {
    const easy = {
      ...request,
      slides: [
        {
          ...request.slides[0],
          answers: [{ student: 1, answer: 'B. girl' }],
        },
      ],
    } as MisconceptionRequest;
    expect(scoreMisconceptions(easy, { misunderstandings: [], strengths: [] })).toEqual({
      structure: 1,
      language: 1,
      grounded: 1,
      catches: 1,
    });
  });

  it('scores nothing when there was no usable reply', () => {
    expect(scoreMisconceptions(request, null)).toEqual({
      structure: 0,
      language: 0,
      grounded: 0,
      catches: 0,
    });
  });

  it('marks down a summary in another language', () => {
    const summary = {
      misunderstandings: [],
      strengths: ['La mayoría de los estudiantes participó con las actividades.'],
    };
    expect(scoreMisconceptions(request, summary)).toMatchObject({ language: 0 });
  });
});
