import { describe, expect, it } from 'vitest';
import type { AssignmentId, ClassId, StudentId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import type { ClassSkillsInput } from './class-skills.ts';
import type { FollowUpResults, FollowUpRow } from './follow-up.ts';
import {
  evidenceAsOf,
  minStudentsShown,
  schoolLearningTotals,
  schoolSkills,
  shownCounts,
  supportImpact,
  supportNeeds,
  type LevelCounts,
} from './school-skills.ts';
import { describeStandard } from './standard-info.ts';
import type { SkillAssignment } from './student-skills.ts';

const counts = (reteach: number, practice: number, demonstrated: number, notEnough = 0) =>
  ({ reteach, practice, demonstrated, not_enough: notEnough }) satisfies LevelCounts;

const skill = (code: string, c: LevelCounts) => ({ standard: describeStandard(code), counts: c });

const classA = 'class-a' as ClassId;
const classB = 'class-b' as ClassId;
const small = 'class-small' as ClassId;

/** A 10-point test on the given standards, due on the given day of December (or undated). */
const test = (id: string, day: number | null, standards: readonly string[]): SkillAssignment => ({
  id: id as AssignmentId,
  title: id,
  points: 10,
  dueDate: day === null ? null : (`2026-12-${String(day).padStart(2, '0')}` as LocalDate),
  standards,
  questions: [],
});

/** Students s0..s(n-1), each scoring the given points on every test listed. */
function classOf(
  tests: readonly SkillAssignment[],
  scores: readonly (readonly number[])[],
): ClassSkillsInput {
  const students = scores.map((_, i) => ({
    id: `s${String(i)}` as StudentId,
    name: `S ${String(i)}`,
  }));
  return {
    assignments: tests,
    students,
    grades: scores.flatMap((perTest, i) =>
      perTest.map((score, t) => ({
        studentId: `s${String(i)}` as StudentId,
        assignmentId: tests[t]?.id ?? ('none' as AssignmentId),
        status: 'graded' as const,
        score,
      })),
    ),
    submissions: [],
    practice: [],
  };
}

describe('School learning: small groups', () => {
  it('shows a class on a standard only when at least five students have a level', () => {
    expect(minStudentsShown).toBe(5);
    expect(shownCounts(counts(1, 1, 2, 9))).toBeNull();
    expect(shownCounts(counts(1, 1, 3, 0))).toEqual(counts(1, 1, 3, 0));
  });
});

describe('School learning: skills across classes', () => {
  it('adds up only the classes big enough to show, so a hidden class cannot be worked out', () => {
    const [row] = schoolSkills([
      { classId: classA, now: [skill('A', counts(2, 2, 6))], then: [] },
      { classId: small, now: [skill('A', counts(0, 0, 3))], then: [] },
      { classId: classB, now: [skill('A', counts(0, 1, 4, 2))], then: [] },
    ]);
    expect(row?.counts).toEqual(counts(2, 3, 10, 2));
    expect(row?.classes).toEqual([
      { classId: classA, counts: counts(2, 2, 6) },
      { classId: small, counts: null },
      { classId: classB, counts: counts(0, 1, 4, 2) },
    ]);
    // 10 of the 15 levelled students shown.
    expect(row?.demonstrated).toBe(67);
  });

  it('compares the share at "demonstrated" with the day chosen', () => {
    const [row] = schoolSkills([
      {
        classId: classA,
        now: [skill('A', counts(1, 1, 8))],
        then: [skill('A', counts(3, 3, 4))],
      },
    ]);
    expect(row?.demonstrated).toBe(80);
    expect(row?.demonstratedThen).toBe(40);
    expect(row?.change).toBe(40);
  });

  it('shows no change when too few students had a level on the day compared', () => {
    const [row] = schoolSkills([
      { classId: classA, now: [skill('A', counts(1, 1, 8))], then: [skill('A', counts(0, 0, 2))] },
    ]);
    expect(row?.demonstratedThen).toBeNull();
    expect(row?.change).toBeNull();
  });

  it('shows no share when every class is too small', () => {
    const [row] = schoolSkills([{ classId: small, now: [skill('A', counts(1, 1, 1))], then: [] }]);
    expect(row?.demonstrated).toBeNull();
    expect(row?.counts).toEqual(counts(0, 0, 0));
  });

  it('puts the standards with most students needing reteaching first, never ranking classes', () => {
    const rows = schoolSkills([
      {
        classId: classA,
        now: [skill('A', counts(1, 0, 9)), skill('B', counts(4, 1, 5))],
        then: [],
      },
      { classId: classB, now: [skill('A', counts(0, 2, 8))], then: [] },
    ]);
    expect(rows.map((r) => r.standard.code)).toEqual(['B', 'A']);
    expect(rows[1]?.classes.map((c) => c.classId)).toEqual([classA, classB]);
  });
});

describe('School learning: the class as it stood on a day', () => {
  it('keeps graded work due by that day, and undated work, which counts as old', () => {
    const input = classOf(
      [test('t1', 1, ['A']), test('t2', 20, ['A']), test('t3', null, ['A'])],
      [[5, 9, 9]],
    );
    expect(evidenceAsOf(input, '2026-12-10' as LocalDate).assignments.map((a) => a.id)).toEqual([
      't1',
      't3',
    ]);
    expect(evidenceAsOf(input, '2026-12-20' as LocalDate).assignments).toHaveLength(3);
  });
});

describe('School learning: support needs by class', () => {
  it('counts each student once, by their lowest level over every standard', () => {
    // Two tests on A, then two on B (two are enough for a level). Per student: A, A, B, B.
    const tests = [
      test('a1', 1, ['A']),
      test('a2', 2, ['A']),
      test('b1', 3, ['B']),
      test('b2', 4, ['B']),
    ];
    const needs = supportNeeds(
      classOf(tests, [
        [5, 5, 9, 9], // reteach on A → targeted
        [7, 7, 9, 9], // practice on A → reinforcement
        [9, 9, 7, 7], // practice on B → reinforcement
        [9, 9, 9, 9], // on track
        [10, 10, 8, 8], // on track
        [], // never graded: no level
      ]),
    );
    expect(needs).toEqual({
      levelled: 5,
      groups: { targeted: 1, reinforcement: 2, onTrack: 2 },
    });
  });

  it('hides the groups of a class with fewer than five students with a level', () => {
    const needs = supportNeeds(
      classOf(
        [test('t1', 1, ['A']), test('t2', 2, ['A'])],
        [
          [5, 5],
          [9, 9],
          [9, 9],
        ],
      ),
    );
    expect(needs).toEqual({ levelled: 3, groups: null });
  });
});

const row = (
  change: number | null,
  before: FollowUpRow['beforeLevel'],
  after: FollowUpRow['afterLevel'],
): FollowUpRow => ({
  studentId: 's' as StudentId,
  before: null,
  after: null,
  change,
  beforeLevel: before,
  afterLevel: after,
});

const results = (rows: readonly FollowUpRow[]): FollowUpResults => ({
  rows,
  withResult: rows.filter((r) => r.afterLevel !== null).length,
  movedUp: 0,
  averageChange: null,
});

describe('School learning: did support work', () => {
  it('counts plans, checks and teachers’ verdicts, and averages the change over the students', () => {
    const impact = supportImpact([
      {
        plan: { outcome: 'worked' },
        results: results([
          row(20, 'reteach', 'practice'),
          row(10, 'practice', 'practice'),
          row(30, 'reteach', 'demonstrated'),
        ]),
      },
      {
        plan: { outcome: 'partly' },
        results: results([row(0, 'practice', 'practice'), row(-10, 'practice', 'reteach')]),
      },
      { plan: { outcome: null }, results: results([row(null, 'reteach', null)]) },
      { plan: { outcome: null }, results: null },
    ]);
    expect(impact).toEqual({
      approved: 4,
      checked: 2,
      outcomes: { worked: 1, partly: 1, not_worked: 0 },
      compared: 5,
      movedUp: 2,
      averageChange: 10,
    });
  });

  it('keeps the before-and-after to itself when fewer than five students were compared', () => {
    const impact = supportImpact([
      { plan: { outcome: 'worked' }, results: results([row(40, 'reteach', 'demonstrated')]) },
    ]);
    expect(impact.compared).toBe(1);
    expect(impact.movedUp).toBeNull();
    expect(impact.averageChange).toBeNull();
  });
});

describe('School learning: headline', () => {
  it('counts students with a level and the share of shown results at "demonstrated"', () => {
    const skills = schoolSkills([
      {
        classId: classA,
        now: [skill('A', counts(1, 1, 3)), skill('B', counts(0, 0, 5))],
        then: [],
      },
    ]);
    const totals = schoolLearningTotals(skills, [
      { levelled: 5, groups: null },
      { levelled: 2, groups: null },
    ]);
    expect(totals).toEqual({ students: 7, results: 10, demonstrated: 80 });
  });

  it('shows no share before any result can be shown', () => {
    expect(schoolLearningTotals([], [])).toEqual({ students: 0, results: 0, demonstrated: null });
  });
});
