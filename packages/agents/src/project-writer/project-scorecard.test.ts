import { describe, expect, it } from 'vitest';
import { someProjectContent } from '@thp/testing';
import { scoreProject, type ProjectCase } from './project-scorecard.ts';

const testCase: ProjectCase = {
  request: {
    subject: 'Math',
    grade: '3',
    standards: [{ code: '3.NF.A.1', description: null }],
    angle: 'our town after the storm',
    days: 3,
    language: 'en',
    supports: [],
  },
  mentions: ['fraction'],
  angleWords: ['storm'],
};

describe('scoreProject', () => {
  it('scores a project on the right days, language, skill and angle', () => {
    expect(
      scoreProject(
        testCase,
        someProjectContent({ deliverables: ['Explain each fraction of your plan.'] }),
      ),
    ).toEqual({ structure: 1, language: 1, focus: 1, realWorld: 1 });
  });

  it('marks a missing project, a wrong day count and a project that ignores the angle', () => {
    expect(scoreProject(testCase, null)).toEqual({
      structure: 0,
      language: 0,
      focus: 0,
      realWorld: 0,
    });
    const off = someProjectContent({
      scenario: 'Plan the class garden with equal beds.',
      days: [['Measure'], ['Plan'], ['Plant'], ['Share']],
    });
    expect(scoreProject(testCase, off)).toMatchObject({ structure: 0, realWorld: 0 });
  });
});
