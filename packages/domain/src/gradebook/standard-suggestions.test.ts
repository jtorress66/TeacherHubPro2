import { describe, expect, it } from 'vitest';
import type {
  AssignmentId,
  ClassId,
  GradeCategoryId,
  QuestionId,
  SchoolId,
} from '../shared/ids.ts';
import { valueOf } from '../test-support.ts';
import { createAssignment } from './assignment.ts';
import { createQuestion } from './question.ts';
import { currentSuggestions, questionForStandards } from './standard-suggestions.ts';

const q1 = 'q1' as QuestionId;
const q2 = 'q2' as QuestionId;
const assignment = valueOf(
  createAssignment({
    id: 'a1' as AssignmentId,
    schoolId: 's1' as SchoolId,
    classId: 'c1' as ClassId,
    categoryId: 'g1' as GradeCategoryId,
    title: 'Fractions',
    standards: ['4.NF.A.1', '4.NF.A.2'],
    questions: [
      valueOf(
        createQuestion({
          id: q1,
          type: 'multiple_choice',
          prompt: 'Which equals 1/2?',
          options: ['2/4', '1/3'],
          correctOption: 0,
          instructions: 'Circle one.',
        }),
      ),
      valueOf(
        createQuestion({ id: q2, type: 'short_answer', prompt: 'Why?', modelAnswer: 'Because' }),
      ),
    ],
  }),
);

describe('questionForStandards', () => {
  it('sends the AI only the question, its type and choices: never answers or model answers', () => {
    expect(assignment.questions.map(questionForStandards)).toEqual([
      { id: q1, type: 'multiple_choice', prompt: 'Which equals 1/2?', options: ['2/4', '1/3'] },
      { id: q2, type: 'short_answer', prompt: 'Why?', options: [] },
    ]);
  });
});

describe('currentSuggestions', () => {
  it('keeps only questions and codes the assignment still has', () => {
    expect(
      currentSuggestions(assignment, [
        { questionId: q1, codes: ['4.NF.A.1', 'GONE.1'] },
        { questionId: 'q9' as QuestionId, codes: ['4.NF.A.1'] },
        { questionId: q2, codes: [] },
      ]),
    ).toEqual([
      { questionId: q1, codes: ['4.NF.A.1'] },
      { questionId: q2, codes: [] },
    ]);
  });
});
