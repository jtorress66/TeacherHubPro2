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
import { followUpResults, isReviewDue, linkFollowUp, recordOutcome } from './follow-up.ts';
import { createSupportPlan, type SupportPlan } from './support-plan.ts';
import type { SkillAssignment } from './student-skills.ts';

const ana = 's-ana' as StudentId;
const ben = 's-ben' as StudentId;
const cy = 's-cy' as StudentId;
const code = 'NF.2';

const made = createSupportPlan(
  {
    id: 'plan-1' as SupportPlanId,
    schoolId: 'school-a' as SchoolId,
    classId: 'class-1' as ClassId,
    teacherId: 'teacher-1' as UserId,
    standard: code,
    level: 'reteach',
    students: [ana, ben, cy],
    approvedAt: new Date('2026-12-01T15:00:00Z'),
    baseline: { [ana]: 35, [ben]: 60, [cy]: null },
  },
  {
    goal: 'Compare fractions',
    strategy: 'Strips.',
    activities: [{ text: 'Strips', minutes: 10 }],
    materials: [],
    check: 'Quiz',
    reviewDate: '2026-12-11',
  },
  '2026-12-01' as LocalDate,
);
if (!made.ok) throw new Error('the sample plan is invalid');
const plan: SupportPlan = made.value;

const check: SkillAssignment = {
  id: 'a-check' as AssignmentId,
  title: 'Fractions check',
  points: 20,
  dueDate: null,
  standards: [code, 'OTHER'],
  questions: [
    { id: 'q1' as QuestionId, points: 10, standards: [code] },
    { id: 'q2' as QuestionId, points: 10, standards: ['OTHER'] },
  ],
};

describe('a plan’s follow-up check', () => {
  it('compares each student’s score when the plan was approved with the follow-up check', () => {
    const results = followUpResults(plan, check, {
      grades: [
        { studentId: ana, assignmentId: check.id, status: 'graded', score: 15 },
        { studentId: ben, assignmentId: check.id, status: 'graded', score: 11 },
        { studentId: cy, assignmentId: check.id, status: 'missing', score: null },
      ],
      submissions: [
        // Ana's per-question scores were confirmed: only the standard's question counts.
        {
          studentId: ana,
          assignmentId: check.id,
          status: 'confirmed',
          questionScores: {
            ['q1' as QuestionId]: { score: 9 },
            ['q2' as QuestionId]: { score: 6 },
          },
        },
      ],
    });

    expect(results.rows).toEqual([
      {
        studentId: ana,
        before: 35,
        after: 90,
        change: 55,
        beforeLevel: 'reteach',
        afterLevel: 'demonstrated',
      },
      // Ben's whole grade counts: 11 of 20.
      {
        studentId: ben,
        before: 60,
        after: 55,
        change: -5,
        beforeLevel: 'reteach',
        afterLevel: 'reteach',
      },
      {
        studentId: cy,
        before: null,
        after: null,
        change: null,
        beforeLevel: null,
        afterLevel: null,
      },
    ]);
    expect(results).toMatchObject({ withResult: 2, movedUp: 1, averageChange: 25 });
  });

  it('has no before for plans approved before it was recorded, and no average without pairs', () => {
    const results = followUpResults({ ...plan, baseline: null }, check, {
      grades: [{ studentId: ana, assignmentId: check.id, status: 'graded', score: 18 }],
      submissions: [],
    });
    expect(results.rows[0]).toMatchObject({ before: null, after: 90, change: null });
    expect(results).toMatchObject({ withResult: 1, movedUp: 0, averageChange: null });
  });

  it('links and unlinks the check', () => {
    expect(linkFollowUp(plan, check.id).followUpAssignmentId).toBe(check.id);
    expect(linkFollowUp(linkFollowUp(plan, check.id), null).followUpAssignmentId).toBeNull();
  });
});

describe('the teacher’s outcome', () => {
  const now = new Date('2026-12-12T15:00:00Z');

  it('records whether the plan worked, with an optional note', () => {
    expect(recordOutcome(plan, 'partly', '  Two of three moved up. ', now)).toEqual({
      ok: true,
      value: { ...plan, outcome: 'partly', outcomeNote: 'Two of three moved up.', outcomeAt: now },
    });
    expect(recordOutcome(plan, 'worked', ' ', now)).toMatchObject({
      ok: true,
      value: { outcome: 'worked', outcomeNote: null },
    });
  });

  it('refuses an unknown outcome or a note over 500 characters', () => {
    expect(recordOutcome(plan, 'great', '', now)).toEqual({
      ok: false,
      error: { field: 'outcome', code: 'required' },
    });
    expect(recordOutcome(plan, 'worked', 'x'.repeat(501), now)).toEqual({
      ok: false,
      error: { field: 'outcomeNote', code: 'too_long' },
    });
  });
});

describe('a plan’s review', () => {
  it('is due from its review date until the teacher records the outcome', () => {
    expect(isReviewDue(plan, '2026-12-10' as LocalDate)).toBe(false);
    expect(isReviewDue(plan, '2026-12-11' as LocalDate)).toBe(true);
    const done = recordOutcome(plan, 'worked', '', new Date());
    expect(done.ok && isReviewDue(done.value, '2026-12-20' as LocalDate)).toBe(false);
  });
});
