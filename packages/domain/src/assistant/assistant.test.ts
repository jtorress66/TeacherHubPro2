import { describe, expect, it } from 'vitest';
import type { GenerationId, SchoolId, UserId } from '../shared/ids.ts';
import {
  createContentRequest,
  questionCountRange,
  type ContentRequestInput,
} from './content-request.ts';
import { removeUnknownCodes } from '../standards/standards-list.ts';
import { createGeneration, maxGenerationLength } from './generation.ts';

const input = (overrides: Partial<ContentRequestInput> = {}): ContentRequestInput => ({
  type: 'worksheet',
  subject: 'math',
  grade: '4',
  topic: 'Equivalent fractions',
  language: 'en',
  ...overrides,
});

describe('createContentRequest', () => {
  it('fills defaults and keeps only the options the content type uses', () => {
    const request = createContentRequest(input({ questionCount: 12, durationMinutes: 30 }));

    expect(request).toEqual({
      ok: true,
      value: {
        type: 'worksheet',
        subject: 'math',
        grade: '4',
        topic: 'Equivalent fractions',
        difficulty: 'medium',
        durationMinutes: null,
        questionCount: null,
        language: 'en',
        instructions: null,
        esl: false,
        supports: [],
        followCurriculum: false,
        standardsList: 'common_core',
      },
    });
  });

  it("keeps the teacher's choice to follow the school's curriculum guide", () => {
    const request = createContentRequest(input({ followCurriculum: true }));

    expect(request.ok && request.value.followCurriculum).toBe(true);
  });

  it('keeps the ESL switch for material written for English learners', () => {
    const request = createContentRequest(input({ esl: true }));

    expect(request.ok && request.value.esl).toBe(true);
  });

  it('keeps the learning-support areas the material is written for, and refuses unknown ones', () => {
    const request = createContentRequest(input({ supports: ['math', 'reading'] }));
    expect(request.ok && request.value.supports).toEqual(['reading', 'math']);
    expect(createContentRequest(input({ supports: ['adhd'] }))).toEqual({
      ok: false,
      error: { field: 'supports', code: 'not_allowed' },
    });
  });

  it('gives a quiz a question count, 10 by default', () => {
    const quiz = createContentRequest(input({ type: 'quiz' }));
    expect(quiz.ok && quiz.value.questionCount).toBe(10);
    const eight = createContentRequest(input({ type: 'quiz', questionCount: 8 }));
    expect(eight.ok && eight.value.questionCount).toBe(8);
  });

  it('gives lesson plans and activities a duration, 45 minutes by default', () => {
    const plan = createContentRequest(input({ type: 'lesson_plan' }));
    expect(plan.ok && plan.value.durationMinutes).toBe(45);
    const activities = createContentRequest(input({ type: 'activities', durationMinutes: 20 }));
    expect(activities.ok && activities.value.durationMinutes).toBe(20);
  });

  it.each([
    [{ type: 'essay' }, 'type', 'not_allowed'],
    [{ subject: 'astrology' }, 'subject', 'not_allowed'],
    [{ grade: '13' }, 'grade', 'not_allowed'],
    [{ topic: '  ' }, 'topic', 'required'],
    [{ difficulty: 'extreme' }, 'difficulty', 'not_allowed'],
    [{ language: 'ru' }, 'language', 'not_allowed'],
    [{ instructions: 'x'.repeat(1001) }, 'instructions', 'too_long'],
  ] as const)('rejects %o', (overrides, field, code) => {
    expect(createContentRequest(input(overrides))).toEqual({ ok: false, error: { field, code } });
  });

  it.each([
    [{ type: 'quiz', questionCount: 101 }, 'questionCount', { min: 1, max: 100 }],
    [{ type: 'quiz', questionCount: 0 }, 'questionCount', { min: 1, max: 100 }],
    [{ type: 'quiz', questionCount: 2.5 }, 'questionCount', { min: 1, max: 100 }],
    [{ type: 'lesson_plan', durationMinutes: 5 }, 'durationMinutes', { min: 10, max: 180 }],
  ] as const)('refuses %o and names the range it allows', (overrides, field, range) => {
    expect(createContentRequest(input(overrides))).toEqual({
      ok: false,
      error: { field, code: 'out_of_range', range },
    });
  });

  it('allows a quiz of up to 100 questions', () => {
    const hundred = createContentRequest(input({ type: 'quiz', questionCount: 100 }));
    expect(hundred.ok && hundred.value.questionCount).toBe(100);
    expect(questionCountRange).toEqual({ min: 1, max: 100, default: 10 });
  });

  it('keeps the standards list the teacher chose, and refuses one the app does not hold', () => {
    const pr = createContentRequest(input({ standardsList: 'puerto_rico' }));
    expect(pr.ok && pr.value.standardsList).toBe('puerto_rico');
    expect(createContentRequest(input({ standardsList: 'mars' }))).toEqual({
      ok: false,
      error: { field: 'standardsList', code: 'not_allowed' },
    });
  });

  it('asks which high school course where the list goes by course', () => {
    const texas = { standardsList: 'texas', grade: '9' };
    expect(createContentRequest(input(texas))).toEqual({
      ok: false,
      error: { field: 'standardsCourse', code: 'required' },
    });
    const chosen = createContentRequest(input({ ...texas, standardsCourse: 'Algebra1' }));
    expect(chosen.ok && chosen.value.standardsCourse).toBe('Algebra1');
    // A course left over from another choice on the form is dropped.
    const grade4 = createContentRequest(
      input({ ...texas, grade: '4', standardsCourse: 'Algebra1' }),
    );
    expect(grade4.ok && 'standardsCourse' in grade4.value).toBe(false);
  });
});

describe('removeUnknownCodes', () => {
  it('keeps official codes and removes invented ones', () => {
    const text =
      'Standards: CCSS.Math.Content.4.NF.A.1, CCSS.Math.Content.4.NF.Z.9 and (CCSS.Fake.1).';
    expect(removeUnknownCodes(text)).toBe('Standards: CCSS.Math.Content.4.NF.A.1, and ().');
  });

  it('leaves text without codes unchanged', () => {
    expect(removeUnknownCodes('# Fractions\n\n- Compare 1/2 and 2/4')).toBe(
      '# Fractions\n\n- Compare 1/2 and 2/4',
    );
  });
});

describe('createGeneration', () => {
  const request = createContentRequest(input());
  if (!request.ok) throw new Error('bad request');
  const base = {
    id: 'gen-1' as GenerationId,
    schoolId: 'school-1' as SchoolId,
    teacherId: 'teacher-1' as UserId,
    request: request.value,
    createdAt: new Date('2026-10-30T12:00:00Z'),
  };

  it('stores the request details with the trimmed content', () => {
    const generation = createGeneration({ ...base, content: '  # Worksheet\n\n1. ___  ' });
    expect(generation).toEqual({
      ok: true,
      value: {
        id: 'gen-1',
        schoolId: 'school-1',
        teacherId: 'teacher-1',
        type: 'worksheet',
        subject: 'math',
        grade: '4',
        topic: 'Equivalent fractions',
        language: 'en',
        content: '# Worksheet\n\n1. ___',
        createdAt: new Date('2026-10-30T12:00:00Z'),
      },
    });
  });

  it('has room for a 100-question quiz with its answer key', () => {
    expect(maxGenerationLength).toBeGreaterThanOrEqual(100_000);
  });

  it('needs content within the length limit', () => {
    expect(createGeneration({ ...base, content: ' ' })).toEqual({
      ok: false,
      error: { field: 'content', code: 'required' },
    });
    expect(createGeneration({ ...base, content: 'x'.repeat(maxGenerationLength + 1) })).toEqual({
      ok: false,
      error: { field: 'content', code: 'too_long' },
    });
  });
});
