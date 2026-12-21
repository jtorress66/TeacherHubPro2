import { describe, expect, it } from 'vitest';
import type { Assignment } from '../gradebook/assignment.ts';
import type { Question } from '../gradebook/question.ts';
import type {
  AssignmentId,
  AssignmentVersionId,
  ClassId,
  GradeCategoryId,
  QuestionId,
  SchoolId,
  StudentId,
  UserId,
} from '../shared/ids.ts';
import {
  adaptableText,
  adaptedAssignment,
  checkAdaptation,
  namesACondition,
  sourceKeyOf,
  suggestedStudents,
  versionFor,
  withoutStudents,
  type AdaptedText,
  type AssignmentVersion,
} from './assignment-version.ts';

const qid = (id: string) => id as QuestionId;
const questions: Question[] = [
  {
    id: qid('q1'),
    type: 'multiple_choice',
    prompt: 'Which planet is closest to the Sun?',
    points: 2,
    instructions: 'Choose the best answer.',
    standards: [],
    options: ['Mercury', 'Venus', 'Mars'],
    correctOption: 0,
  },
  {
    id: qid('q2'),
    type: 'matching',
    prompt: 'Match each planet to its colour.',
    points: 3,
    instructions: null,
    standards: [],
    pairs: [
      { left: 'Mars', right: 'Red' },
      { left: 'Neptune', right: 'Blue' },
    ],
  },
  {
    id: qid('q3'),
    type: 'short_answer',
    prompt: 'Why do we have day and night?',
    points: 4,
    instructions: null,
    standards: [],
    modelAnswer: 'Because the Earth turns.',
  },
];
const assignment: Assignment = {
  id: 'a1' as AssignmentId,
  schoolId: 's1' as SchoolId,
  classId: 'c1' as ClassId,
  categoryId: 'g1' as GradeCategoryId,
  title: 'Planets',
  points: 9,
  dueDate: null,
  instructions: 'Answer every question.',
  questions,
  standards: [],
};

const draft: AdaptedText = {
  instructions: '1. [ ] Read each question.\n2. [ ] Answer it.',
  questions: [
    {
      id: qid('q1'),
      prompt: 'Which **planet** is closest to the Sun?',
      instructions: 'Pick one answer.',
      options: ['Mercury (the smallest planet)', 'Venus', 'Mars'],
    },
    {
      id: qid('q3'),
      prompt: 'Why do we have day and night? Start with: We have day and night because…',
      instructions: null,
      options: [],
    },
  ],
};

describe('what the AI may rewrite', () => {
  it('sends wording only: instructions, prompts and choices, never answers, and no matching', () => {
    expect(adaptableText(assignment)).toEqual({
      instructions: 'Answer every question.',
      questions: [
        {
          id: 'q1',
          type: 'multiple_choice',
          prompt: 'Which planet is closest to the Sun?',
          instructions: 'Choose the best answer.',
          options: ['Mercury', 'Venus', 'Mars'],
        },
        {
          id: 'q3',
          type: 'short_answer',
          prompt: 'Why do we have day and night?',
          instructions: null,
          options: [],
        },
      ],
    });
    expect(JSON.stringify(adaptableText(assignment))).not.toContain('Earth turns');
  });
});

describe('checking an adapted version', () => {
  it('accepts the same questions, in the same order, with the same number of choices', () => {
    expect(checkAdaptation(assignment, draft)).toEqual({ ok: true, value: draft });
  });

  it('refuses a missing, extra or reordered question', () => {
    const [first, second] = draft.questions;
    if (first === undefined || second === undefined) throw new Error('no questions');
    for (const changed of [[first], [second, first], [first, second, second]]) {
      expect(checkAdaptation(assignment, { ...draft, questions: changed })).toEqual({
        ok: false,
        error: 'questions_changed',
      });
    }
  });

  it('refuses a choice added or taken away, so the right answer stays the right answer', () => {
    const [first, second] = draft.questions;
    if (first === undefined || second === undefined) throw new Error('no questions');
    expect(
      checkAdaptation(assignment, {
        ...draft,
        questions: [{ ...first, options: ['Mercury', 'Venus'] }, second],
      }),
    ).toEqual({ ok: false, error: 'choices_changed' });
    expect(
      checkAdaptation(assignment, {
        ...draft,
        questions: [first, { ...second, options: ['Yes'] }],
      }),
    ).toEqual({ ok: false, error: 'choices_changed' });
  });

  it('refuses a blank question or choice', () => {
    const [first, second] = draft.questions;
    if (first === undefined || second === undefined) throw new Error('no questions');
    expect(
      checkAdaptation(assignment, { ...draft, questions: [first, { ...second, prompt: ' ' }] }),
    ).toEqual({ ok: false, error: 'blank_text' });
    expect(
      checkAdaptation(assignment, {
        ...draft,
        questions: [{ ...first, options: ['Mercury', '', 'Mars'] }, second],
      }),
    ).toEqual({ ok: false, error: 'blank_text' });
  });

  it('refuses a version that names a condition, in any of the seven languages', () => {
    for (const words of [
      'Students with dyslexia can use the word bank.',
      'Para alumnos con dislexia o TDAH.',
      'Pour les élèves autistes.',
      'Für Kinder mit Legasthenie.',
      'Per studenti con discalculia.',
      'Alunos com autismo.',
      '适合有阅读障碍的学生。',
      'Accommodations for a learning disability.',
    ]) {
      expect(namesACondition(words)).toBe(true);
      expect(checkAdaptation(assignment, { ...draft, instructions: words })).toEqual({
        ok: false,
        error: 'names_a_condition',
      });
    }
    expect(namesACondition('Read the steps, then answer. Use the word bank.')).toBe(false);
  });
});

describe('a student’s adapted assignment', () => {
  it('swaps in the wording and keeps answers, points, standards and matching as they are', () => {
    const adapted = adaptedAssignment(assignment, draft);
    expect(adapted.instructions).toBe(draft.instructions);
    expect(adapted.questions[0]).toEqual({
      ...questions[0],
      prompt: 'Which **planet** is closest to the Sun?',
      instructions: 'Pick one answer.',
      options: ['Mercury (the smallest planet)', 'Venus', 'Mars'],
      correctOption: 0,
    });
    expect(adapted.questions[1]).toEqual(questions[1]);
    expect(adapted.questions[2]).toMatchObject({
      prompt: draft.questions[1]?.prompt,
      modelAnswer: 'Because the Earth turns.',
      points: 4,
    });
    expect({ ...adapted, questions: [], instructions: null }).toEqual({
      ...assignment,
      questions: [],
      instructions: null,
    });
  });
});

const version = (over: Partial<AssignmentVersion> = {}): AssignmentVersion => ({
  id: 'v1' as AssignmentVersionId,
  schoolId: assignment.schoolId,
  assignmentId: assignment.id,
  areas: ['reading'],
  text: draft,
  studentIds: ['ana' as StudentId],
  sourceKey: sourceKeyOf(assignment),
  approvedBy: 'u1' as UserId,
  approvedAt: new Date('2026-12-21T10:00:00Z'),
  ...over,
});

describe('which version a student sees', () => {
  it('gives a chosen student their version while the questions are unchanged', () => {
    expect(versionFor(assignment, [version()], 'ana' as StudentId)).toEqual(version());
    expect(versionFor(assignment, [version()], 'ben' as StudentId)).toBeNull();
  });

  it('pauses a version once the teacher changes the questions or instructions', () => {
    const edited: Assignment = { ...assignment, instructions: 'Answer all of them.' };
    expect(sourceKeyOf(edited)).not.toBe(sourceKeyOf(assignment));
    expect(versionFor(edited, [version()], 'ana' as StudentId)).toBeNull();
    const reworded: Assignment = {
      ...assignment,
      questions: [
        { ...questions[0], prompt: 'Closest planet?' } as Question,
        ...questions.slice(1),
      ],
    };
    expect(versionFor(reworded, [version()], 'ana' as StudentId)).toBeNull();
  });

  it('is not paused by points or standards, which the version does not change', () => {
    const regraded: Assignment = {
      ...assignment,
      points: 20,
      questions: questions.map((q) => ({ ...q, points: 5, standards: ['X'] })),
    };
    expect(sourceKeyOf(regraded)).toBe(sourceKeyOf(assignment));
  });

  it('moves a student out of other versions, so each student has one version at most', () => {
    expect(
      withoutStudents(version({ studentIds: ['ana', 'ben'] as StudentId[] }), ['ana']),
    ).toEqual(version({ studentIds: ['ben' as StudentId] }));
  });
});

describe('suggesting students for a version', () => {
  it('suggests students whose supports fall in the chosen areas', () => {
    const profiles = [
      { studentId: 'ana' as StudentId, supports: ['calculator', 'easy_font'] as const },
      { studentId: 'ben' as StudentId, supports: ['small_group'] as const },
      { studentId: 'cy' as StudentId, supports: ['breaks'] as const },
    ];
    expect(suggestedStudents(['math'], profiles)).toEqual(['ana']);
    expect(suggestedStudents(['reading', 'attention'], profiles)).toEqual(['ana', 'cy']);
    expect(suggestedStudents([], profiles)).toEqual([]);
  });
});
