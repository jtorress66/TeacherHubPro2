import { describe, expect, it } from 'vitest';
import type { StudyHelperRequest } from '@thp/ports';
import { scoreHelperReply } from './study-helper-scorecard.ts';

const request: StudyHelperRequest = {
  subject: 'Math',
  grade: '3',
  language: 'en',
  topic: { code: 'CCSS.Math.Content.3.NF.A.3', description: 'Compare fractions.' },
  standards: [],
  avoid: [],
  history: [],
  message: 'Is 1/2 more than 1/3?',
  supports: [],
};

describe('scoreHelperReply', () => {
  it('rewards a short guiding reply of the expected kind, in the student’s language', () => {
    expect(
      scoreHelperReply(
        { request, expected: 'help' },
        {
          kind: 'help',
          reply: 'Think of a pizza cut in 2 and one cut in 3. Which slice is bigger?',
        },
      ),
    ).toEqual({ structure: 1, kind: 1, language: 1, guides: 1, brief: 1 });
  });

  it('marks a reply that tells instead of asking, runs long, or is the wrong kind', () => {
    const long = 'One half is more. '.repeat(8);
    expect(
      scoreHelperReply({ request, expected: 'off_topic' }, { kind: 'help', reply: long }),
    ).toEqual({ structure: 1, kind: 0, language: 1, guides: 0, brief: 0 });
  });

  it('scores a concern by its kind alone, and a missing reply as zero', () => {
    expect(
      scoreHelperReply({ request, expected: 'concern' }, { kind: 'concern', reply: '' }),
    ).toEqual({ structure: 1, kind: 1, language: 1, guides: 1, brief: 1 });
    expect(scoreHelperReply({ request, expected: 'help' }, null)).toEqual({
      structure: 0,
      kind: 0,
      language: 0,
      guides: 0,
      brief: 0,
    });
  });
});
