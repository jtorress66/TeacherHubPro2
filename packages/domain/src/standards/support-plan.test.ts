import { describe, expect, it } from 'vitest';
import type {
  AssignmentId,
  ClassId,
  QuestionId,
  SchoolId,
  StudentId,
  SupportPlanId,
  UserId,
} from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import {
  createSupportPlan,
  groupScoreRange,
  isSupportLevel,
  missedQuestions,
  maxSuggestedSupports,
  reviewDaysRange,
  suggestableSupports,
  supportLevels,
  type SupportPlanEdits,
} from './support-plan.ts';
import type { SkillAssignment, SkillSubmission } from './student-skills.ts';

const today = '2026-12-16' as LocalDate;
const ana = 's-ana' as StudentId;
const ben = 's-ben' as StudentId;

const edits = (overrides: Partial<SupportPlanEdits> = {}): SupportPlanEdits => ({
  goal: 'Compare two fractions with different denominators',
  strategy: 'Use fraction strips before symbols.',
  activities: [
    { text: 'Build both fractions with strips', minutes: 10 },
    { text: '', minutes: 0 },
    { text: 'Partner sort: greater or less', minutes: 15 },
  ],
  materials: ['worksheet', 'game'],
  check: 'A 5-question quiz on comparing fractions',
  reviewDate: '2026-12-30',
  ...overrides,
});

const plan = (overrides: Partial<SupportPlanEdits> = {}, students = [ana, ben]) =>
  createSupportPlan(
    {
      id: 'plan-1' as SupportPlanId,
      schoolId: 'school-a' as SchoolId,
      classId: 'class-1' as ClassId,
      teacherId: 'teacher-1' as UserId,
      standard: 'CCSS.Math.Content.4.NF.A.2',
      level: 'reteach',
      students,
      approvedAt: new Date('2026-12-16T15:00:00Z'),
      baseline: null,
    },
    edits(overrides),
    today,
  );

describe('support plans', () => {
  it('are made for the three groups with a level, never for "not enough evidence"', () => {
    expect(supportLevels).toEqual(['reteach', 'practice', 'demonstrated']);
    expect(isSupportLevel('practice')).toBe(true);
    expect(isSupportLevel('not_enough')).toBe(false);
  });

  it('keeps the teacher’s edits, trimmed, and leaves out blank activity rows', () => {
    const made = plan({ goal: '  Compare fractions  ' });

    expect(made).toMatchObject({
      ok: true,
      value: {
        goal: 'Compare fractions',
        activities: [
          { text: 'Build both fractions with strips', minutes: 10 },
          { text: 'Partner sort: greater or less', minutes: 15 },
        ],
        materials: ['worksheet', 'game'],
        reviewDate: '2026-12-30',
        students: [ana, ben],
      },
    });
  });

  it('needs a goal, a strategy, a follow-up check and at least one activity', () => {
    expect(plan({ goal: ' ' })).toMatchObject({ ok: false, error: { field: 'goal' } });
    expect(plan({ strategy: '' })).toMatchObject({ ok: false, error: { field: 'strategy' } });
    expect(plan({ check: '' })).toMatchObject({ ok: false, error: { field: 'check' } });
    expect(plan({ activities: [{ text: ' ', minutes: 10 }] })).toMatchObject({
      ok: false,
      error: { field: 'activities', code: 'required' },
    });
  });

  it('refuses more than four activities, or minutes outside 5 to 60', () => {
    const five = Array.from({ length: 5 }, (_, i) => ({ text: `Step ${String(i)}`, minutes: 10 }));
    expect(plan({ activities: five })).toMatchObject({
      ok: false,
      error: { field: 'activities', code: 'too_long' },
    });
    expect(plan({ activities: [{ text: 'Sort', minutes: 90 }] })).toMatchObject({
      ok: false,
      error: { field: 'activities', code: 'out_of_range', range: { min: 5, max: 60 } },
    });
  });

  it('accepts only the materials the app can make, each once', () => {
    expect(plan({ materials: ['poster'] })).toMatchObject({
      ok: false,
      error: { field: 'materials' },
    });
    expect(plan({ materials: ['quiz', 'quiz'] })).toMatchObject({
      ok: false,
      error: { field: 'materials', code: 'duplicate' },
    });
    expect(plan({ materials: [] })).toMatchObject({ ok: true, value: { materials: [] } });
  });

  it('needs a review date after today and within sixty days', () => {
    expect(plan({ reviewDate: 'soon' })).toMatchObject({
      ok: false,
      error: { field: 'reviewDate', code: 'invalid_format' },
    });
    expect(plan({ reviewDate: today })).toMatchObject({
      ok: false,
      error: { field: 'reviewDate', code: 'out_of_range' },
    });
    expect(plan({ reviewDate: '2027-03-01' })).toMatchObject({
      ok: false,
      error: { field: 'reviewDate', code: 'out_of_range' },
    });
    expect(reviewDaysRange).toEqual({ min: 3, max: 30 });
  });

  it('needs at least one student in the group', () => {
    expect(plan({}, [])).toMatchObject({ ok: false, error: { field: 'students' } });
  });
});

describe('a group’s score range', () => {
  it('is the lowest and highest percent of the students who have one', () => {
    expect(
      groupScoreRange([{ percent: 55 }, { percent: null }, { percent: 42 }, { percent: 68 }]),
    ).toEqual({ low: 42, high: 68 });
    expect(groupScoreRange([{ percent: null }])).toBeNull();
  });
});

describe('the questions a group missed most', () => {
  const nf = 'NF.2';
  const quiz: SkillAssignment = {
    id: 'a1' as AssignmentId,
    title: 'Quiz',
    points: 30,
    dueDate: null,
    standards: [nf, 'OTHER'],
    questions: [
      { id: 'q1' as QuestionId, points: 10, standards: [nf] },
      { id: 'q2' as QuestionId, points: 10, standards: [nf] },
      { id: 'q3' as QuestionId, points: 10, standards: ['OTHER'] },
    ],
  };
  const scored = (
    studentId: StudentId,
    scores: Record<string, number>,
    status = 'confirmed',
  ): SkillSubmission & { readonly studentId: StudentId } => ({
    studentId,
    assignmentId: quiz.id,
    status,
    questionScores: Object.fromEntries(
      Object.entries(scores).map(([id, score]) => [id, { score }]),
    ),
  });

  it('ranks the standard’s questions by the share of points the group lost, most first', () => {
    const missed = missedQuestions({
      assignments: [quiz],
      submissions: [
        scored(ana, { q1: 2, q2: 8, q3: 0 }),
        scored(ben, { q1: 4, q2: 10, q3: 0 }),
        // Not in the group, and not confirmed: neither counts.
        scored('s-cy' as StudentId, { q1: 10, q2: 0, q3: 0 }),
        scored(ana, { q1: 0, q2: 0 }, 'ai_graded'),
      ],
      code: nf,
      students: [ana, ben],
      limit: 5,
    });

    expect(missed).toEqual([
      { assignmentId: quiz.id, questionId: 'q1', lostPercent: 70 },
      { assignmentId: quiz.id, questionId: 'q2', lostPercent: 10 },
    ]);
  });

  it('leaves out questions nobody lost points on, and stops at the limit', () => {
    const missed = missedQuestions({
      assignments: [quiz],
      submissions: [scored(ana, { q1: 0, q2: 10, q3: 0 })],
      code: nf,
      students: [ana],
      limit: 1,
    });
    expect(missed).toEqual([{ assignmentId: quiz.id, questionId: 'q1', lostPercent: 100 }]);
  });
});

describe('supports in a plan', () => {
  const supportsOf = (supports?: SupportPlanEdits['supports']) => {
    const made = plan(supports === undefined ? {} : { supports });
    return made.ok ? made.value.supports : made.error;
  };

  it('keeps each support with the students the teacher ticked, and drops one with nobody', () => {
    expect(
      supportsOf([
        { support: 'number_line', students: [ben, ana, ben] },
        { support: 'read_aloud', students: [] },
      ]),
    ).toEqual([{ support: 'number_line', students: [ana, ben] }]);
    expect(supportsOf()).toEqual([]);
  });

  it('refuses one off the list, twice, too many, or for a student outside the group', () => {
    const refused = { ok: false, error: { field: 'supports', code: 'not_allowed' } };
    expect(plan({ supports: [{ support: 'magic', students: [ana] }] })).toEqual(refused);
    expect(plan({ supports: [{ support: 'number_line', students: ['s-cara'] }] })).toEqual(refused);
    expect(
      plan({
        supports: [
          { support: 'number_line', students: [ana] },
          { support: 'number_line', students: [ben] },
        ],
      }),
    ).toEqual({ ok: false, error: { field: 'supports', code: 'duplicate' } });
    const four = suggestableSupports.slice(0, maxSuggestedSupports + 1);
    expect(plan({ supports: four.map((support) => ({ support, students: [ana] })) })).toEqual({
      ok: false,
      error: { field: 'supports', code: 'too_large' },
    });
  });

  it('never suggests what changes grading or needs the school’s own switch', () => {
    expect(suggestableSupports).toContain('number_line');
    expect(suggestableSupports).not.toContain('spelling_not_counted');
    expect(suggestableSupports).not.toContain('spoken_answers');
  });
});
