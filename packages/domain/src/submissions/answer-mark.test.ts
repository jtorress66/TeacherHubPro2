import { describe, expect, it } from 'vitest';
import type { AssignmentId, QuestionId, SchoolId, StudentId, SubmissionId } from '../shared/ids.ts';
import { answerMark, confirmedMarks } from './answer-mark.ts';
import type { Submission } from './submission.ts';

const q = (id: string) => id as QuestionId;

const submission = (overrides: Partial<Submission> = {}): Submission => ({
  id: 'sub-1' as SubmissionId,
  schoolId: 'school-1' as SchoolId,
  assignmentId: 'quiz-1' as AssignmentId,
  studentId: 'ana' as StudentId,
  answers: {},
  submittedAt: new Date('2026-12-01T10:00:00Z'),
  maxPoints: 9,
  late: false,
  questionScores: {
    [q('q1')]: { score: 2, feedback: null, source: 'auto' },
    [q('q2')]: { score: 0, feedback: null, source: 'auto' },
    [q('q3')]: { score: 1, feedback: null, source: 'auto' },
    [q('q4')]: { score: 3, feedback: 'Well argued', source: 'ai' },
  },
  status: 'confirmed',
  aiDraft: { score: 6, feedback: 'Good effort' },
  aiFailure: null,
  finalScore: 6,
  confirmedBy: null,
  ...overrides,
});

const questions = [
  { id: q('q1'), points: 2 },
  { id: q('q2'), points: 2 },
  { id: q('q3'), points: 2 },
  { id: q('q4'), points: 3 },
];

describe('answerMark', () => {
  it('marks a code-scored answer right when it earned every point and wrong when it earned none', () => {
    expect(answerMark({ score: 2, source: 'auto' }, 2)).toBe('correct');
    expect(answerMark({ score: 0, source: 'auto' }, 2)).toBe('incorrect');
  });

  it('gives no mark for partial credit or an AI suggestion', () => {
    expect(answerMark({ score: 1, source: 'auto' }, 2)).toBeNull();
    expect(answerMark({ score: 3, source: 'ai' }, 3)).toBeNull();
  });
});

describe('confirmedMarks', () => {
  it('shows a student ✓ or ✗ only on code-scored answers, once the teacher confirmed the grade', () => {
    expect(confirmedMarks(submission(), questions)).toEqual({ q1: 'correct', q2: 'incorrect' });
  });

  it('shows nothing before the teacher confirms', () => {
    expect(confirmedMarks(submission({ status: 'submitted' }), questions)).toEqual({});
    expect(confirmedMarks(submission({ status: 'ai_graded' }), questions)).toEqual({});
  });

  it('skips a question that was removed or never scored', () => {
    expect(confirmedMarks(submission(), [{ id: q('q9'), points: 1 }])).toEqual({});
  });
});
