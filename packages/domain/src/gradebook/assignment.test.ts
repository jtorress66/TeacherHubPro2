import { describe, expect, it } from 'vitest';
import {
  type AssignmentId,
  type ClassId,
  type GradeCategoryId,
  type QuestionId,
  type SchoolId,
} from '../shared/ids.ts';
import { errorOf, valueOf } from '../test-support.ts';
import {
  createAssignment,
  maxPoints,
  maxAssignmentStandards,
  replaceQuestions,
  setAssignmentStandards,
  setInstructions,
  tagQuestions,
  updateAssignment,
} from './assignment.ts';
import { createGradeCategory, standardCategories, updateGradeCategory } from './grade-category.ts';
import { createQuestion, type Question } from './question.ts';

const schoolId = 'school-1' as SchoolId;
const classId = 'class-1' as ClassId;
const base = {
  id: 'a1' as AssignmentId,
  schoolId,
  classId,
  categoryId: 'cat-1' as GradeCategoryId,
  title: 'Quiz 1',
};
const question = (id: string, points: number) =>
  valueOf(createQuestion({ type: 'short_answer', id: id as QuestionId, prompt: 'Why?', points }));

describe('createAssignment', () => {
  it('defaults to 100 points, no due date and no questions', () => {
    expect(valueOf(createAssignment(base))).toEqual({
      ...base,
      points: 100,
      dueDate: null,
      instructions: null,
      questions: [],
      standards: [],
    });
  });

  it('keeps a due date and questions', () => {
    const assignment = valueOf(
      createAssignment({ ...base, dueDate: '2026-09-18', questions: [question('q1', 4)] }),
    );
    expect(assignment.dueDate).toBe('2026-09-18');
    expect(assignment.questions).toHaveLength(1);
  });

  it('rejects a blank title, non-positive points, a bad due date and repeated question ids', () => {
    expect(errorOf(createAssignment({ ...base, title: '' }))).toEqual({
      field: 'title',
      code: 'required',
    });
    expect(errorOf(createAssignment({ ...base, points: 0 }))).toEqual({
      field: 'points',
      code: 'out_of_range',
    });
    expect(errorOf(createAssignment({ ...base, dueDate: 'Friday' }))).toEqual({
      field: 'dueDate',
      code: 'invalid_format',
    });
    expect(
      errorOf(createAssignment({ ...base, questions: [question('q1', 1), question('q1', 2)] })),
    ).toEqual({ field: 'questions', code: 'duplicate' });
  });
});

describe('updateAssignment', () => {
  it('replaces the editable fields with the same rules and keeps the id and questions', () => {
    const assignment = valueOf(createAssignment({ ...base, questions: [question('q1', 4)] }));
    const updated = valueOf(
      updateAssignment(assignment, {
        title: ' Quiz 2 ',
        categoryId: 'cat-2' as GradeCategoryId,
        points: 20,
        dueDate: '2026-10-01',
      }),
    );

    expect(updated).toEqual({
      ...assignment,
      title: 'Quiz 2',
      categoryId: 'cat-2',
      points: 20,
      dueDate: '2026-10-01',
    });
    expect(errorOf(updateAssignment(assignment, { ...base, points: -1 }))).toEqual({
      field: 'points',
      code: 'out_of_range',
    });
  });
});

describe('replaceQuestions and setInstructions', () => {
  const assignment = valueOf(createAssignment({ ...base, questions: [question('q1', 4)] }));

  it('replaces the questions, keeping the other details', () => {
    const updated = valueOf(replaceQuestions(assignment, [question('q1', 2), question('q2', 3)]));
    expect(updated.questions.map((q) => q.id)).toEqual(['q1', 'q2']);
    expect(updated.title).toBe('Quiz 1');
  });

  it('refuses repeated question ids', () => {
    expect(errorOf(replaceQuestions(assignment, [question('q1', 1), question('q1', 1)]))).toEqual({
      field: 'questions',
      code: 'duplicate',
    });
  });

  it('keeps trimmed general instructions within the limit', () => {
    expect(valueOf(setInstructions(assignment, ' Use a pencil. ')).instructions).toBe(
      'Use a pencil.',
    );
    expect(valueOf(setInstructions(assignment, ' ')).instructions).toBeNull();
    expect(errorOf(setInstructions(assignment, 'x'.repeat(5001)))).toEqual({
      field: 'instructions',
      code: 'too_long',
    });
  });
});

describe('maxPoints', () => {
  it('max is the sum of question points', () => {
    const assignment = valueOf(
      createAssignment({
        ...base,
        points: 100,
        questions: [question('q1', 10), question('q2', 5)],
      }),
    );
    expect(maxPoints(assignment)).toBe(15);
  });

  it('falls back to points with no questions', () => {
    expect(maxPoints(valueOf(createAssignment({ ...base, points: 40 })))).toBe(40);
  });
});

describe('createGradeCategory', () => {
  const input = { id: 'cat-1' as GradeCategoryId, schoolId, classId, name: 'Tests' };

  it('defaults the weight to 100%', () => {
    expect(valueOf(createGradeCategory(input))).toEqual({ ...input, weightPercent: 100 });
  });

  it('accepts weights from 0 to 100 and rejects others', () => {
    expect(valueOf(createGradeCategory({ ...input, weightPercent: 0 })).weightPercent).toBe(0);
    expect(valueOf(createGradeCategory({ ...input, weightPercent: 37.5 })).weightPercent).toBe(
      37.5,
    );
    for (const weightPercent of [-1, 101, Number.NaN]) {
      expect(errorOf(createGradeCategory({ ...input, weightPercent }))).toEqual({
        field: 'weightPercent',
        code: 'out_of_range',
      });
    }
  });

  it('rejects a blank name', () => {
    expect(errorOf(createGradeCategory({ ...input, name: ' ' }))).toEqual({
      field: 'name',
      code: 'required',
    });
  });
});

describe('updateGradeCategory', () => {
  it('renames and reweights with the same rules, keeping the id and class', () => {
    const category = valueOf(
      createGradeCategory({ id: 'cat-1' as GradeCategoryId, schoolId, classId, name: 'Tests' }),
    );

    expect(valueOf(updateGradeCategory(category, { name: 'Exams', weightPercent: 40 }))).toEqual({
      ...category,
      name: 'Exams',
      weightPercent: 40,
    });
    expect(errorOf(updateGradeCategory(category, { name: 'Exams', weightPercent: 120 }))).toEqual({
      field: 'weightPercent',
      code: 'out_of_range',
    });
  });
});

describe('standardCategories', () => {
  it('are homework 25, quiz 25, test 30 and project 20, adding up to 100', () => {
    expect(standardCategories).toEqual([
      { key: 'homework', weightPercent: 25 },
      { key: 'quiz', weightPercent: 25 },
      { key: 'test', weightPercent: 30 },
      { key: 'project', weightPercent: 20 },
    ]);
  });
});

describe('setAssignmentStandards', () => {
  const assignment = valueOf(createAssignment({ ...base, questions: [question('q1', 4)] }));

  it('keeps the codes the teacher chose, trimmed and once each, with the other details', () => {
    const tagged = valueOf(
      setAssignmentStandards(assignment, [' 4.OA.A.1 ', '4.L.1', '4.OA.A.1', '']),
    );

    expect(tagged.standards).toEqual(['4.OA.A.1', '4.L.1']);
    expect(tagged.questions).toEqual(assignment.questions);
    expect(valueOf(setAssignmentStandards(tagged, [])).standards).toEqual([]);
  });

  it(`refuses codes with spaces, over 40 characters, or more than ${String(maxAssignmentStandards)}`, () => {
    expect(errorOf(setAssignmentStandards(assignment, ['4 OA']))).toEqual({
      field: 'standards',
      code: 'invalid_format',
    });
    expect(errorOf(setAssignmentStandards(assignment, ['x'.repeat(41)]))).toEqual({
      field: 'standards',
      code: 'too_long',
    });
    const many = Array.from({ length: maxAssignmentStandards + 1 }, (_, i) => `C.${String(i)}`);
    expect(errorOf(setAssignmentStandards(assignment, many))).toEqual({
      field: 'standards',
      code: 'out_of_range',
    });
  });

  it('keeps its standards when the details or questions change', () => {
    const tagged = valueOf(setAssignmentStandards(assignment, ['4.L.1']));
    const details = { title: 'Quiz 2', categoryId: base.categoryId, points: 10, dueDate: null };

    expect(valueOf(updateAssignment(tagged, details)).standards).toEqual(['4.L.1']);
    expect(valueOf(replaceQuestions(tagged, [])).standards).toEqual(['4.L.1']);
  });

  it('removes a standard from the questions when it is removed from the assignment', () => {
    const tested = valueOf(
      createQuestion({
        type: 'true_false',
        id: 'q2' as QuestionId,
        prompt: 'Sun?',
        answer: true,
        standards: ['4.L.1', '4.OA.A.1'],
      }),
    );
    const tagged = valueOf(
      replaceQuestions(valueOf(setAssignmentStandards(assignment, ['4.L.1', '4.OA.A.1'])), [
        tested,
      ]),
    );

    const narrowed = valueOf(setAssignmentStandards(tagged, ['4.OA.A.1']));

    expect(narrowed.questions[0]?.standards).toEqual(['4.OA.A.1']);
  });

  it('gives questions saved before questions had standards an empty list', () => {
    // As stored before questions had standards.
    const saved = { ...question('q2', 4), standards: undefined } as unknown as Question;

    const assignment = valueOf(createAssignment({ ...base, questions: [saved] }));

    expect(assignment.questions[0]?.standards).toEqual([]);
  });

  it("adds a question's typed code to the assignment's standards too", () => {
    const tested = valueOf(
      createQuestion({
        type: 'true_false',
        id: 'q2' as QuestionId,
        prompt: 'Sun?',
        answer: true,
        standards: ['4.L.1', 'PR.MAT.4'],
      }),
    );
    const tagged = valueOf(setAssignmentStandards(assignment, ['4.L.1']));

    expect(valueOf(replaceQuestions(tagged, [tested])).standards).toEqual(['4.L.1', 'PR.MAT.4']);
  });

  it(`refuses question codes that would take the assignment past ${String(maxAssignmentStandards)}`, () => {
    const full = valueOf(
      setAssignmentStandards(
        assignment,
        Array.from({ length: maxAssignmentStandards }, (_, i) => `C.${String(i)}`),
      ),
    );
    const tested = valueOf(
      createQuestion({
        type: 'true_false',
        id: 'q2' as QuestionId,
        prompt: 'Sun?',
        answer: true,
        standards: ['NEW.1'],
      }),
    );

    expect(errorOf(replaceQuestions(full, [tested]))).toEqual({
      field: 'standards',
      code: 'out_of_range',
    });
  });
});

describe('tagQuestions', () => {
  const assignment = valueOf(
    setAssignmentStandards(
      valueOf(createAssignment({ ...base, questions: [question('q1', 4), question('q2', 6)] })),
      ['4.L.1', '4.OA.A.1'],
    ),
  );

  it('sets the standards of the questions named, keeping the others', () => {
    const once = valueOf(tagQuestions(assignment, { q1: ['4.L.1'], q2: ['4.OA.A.1'] }));
    const tagged = valueOf(tagQuestions(once, { q1: [' 4.OA.A.1 ', '4.L.1'] }));

    expect(tagged.questions.map((q) => q.standards)).toEqual([['4.OA.A.1', '4.L.1'], ['4.OA.A.1']]);
    expect(tagged.questions.map((q) => q.prompt)).toEqual(['Why?', 'Why?']);
  });

  it("adds a typed code to the assignment's standards", () => {
    expect(valueOf(tagQuestions(assignment, { q2: ['PR.MAT.4'] })).standards).toEqual([
      '4.L.1',
      '4.OA.A.1',
      'PR.MAT.4',
    ]);
  });

  it('names the question whose codes break a rule, and refuses an unknown question', () => {
    expect(errorOf(tagQuestions(assignment, { q2: ['A', 'B', 'C', 'D', 'E', 'F'] }))).toEqual({
      field: 'questions.1.standards',
      code: 'out_of_range',
    });
    expect(errorOf(tagQuestions(assignment, { q1: ['4 L'] }))).toEqual({
      field: 'questions.0.standards',
      code: 'invalid_format',
    });
    expect(errorOf(tagQuestions(assignment, { q9: ['4.L.1'] }))).toEqual({
      field: 'questions',
      code: 'not_allowed',
    });
  });
});
