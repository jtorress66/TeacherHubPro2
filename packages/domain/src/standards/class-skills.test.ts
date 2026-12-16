import { describe, expect, it } from 'vitest';
import type { AssignmentId, StudentId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import { classSkills, skillsNeedingAttention, type ClassSkillsInput } from './class-skills.ts';
import type { SkillAssignment } from './student-skills.ts';

const ana = 'ana' as StudentId;
const ben = 'ben' as StudentId;
const cara = 'cara' as StudentId;
const dan = 'dan' as StudentId;
const students = [
  { id: ana, name: 'Ana Zayas' },
  { id: ben, name: 'Ben Acosta' },
  { id: cara, name: 'Cara Morales' },
  { id: dan, name: 'Dan Ortiz' },
];

/** A 10-point test on the given standards, due on the given day of December. */
const test = (id: string, day: number, standards: readonly string[]): SkillAssignment => ({
  id: id as AssignmentId,
  title: id,
  points: 10,
  dueDate: `2026-12-${String(day).padStart(2, '0')}` as LocalDate,
  standards,
  questions: [],
});

const scores = (assignmentId: string, rows: Record<string, number>) =>
  Object.entries(rows).map(([studentId, score]) => ({
    studentId: studentId as StudentId,
    assignmentId: assignmentId as AssignmentId,
    status: 'graded' as const,
    score,
  }));

/** Two tests on A and B: Ana reteach, Ben practice, Cara demonstrated, Dan never graded. */
const input: ClassSkillsInput = {
  assignments: [test('t1', 1, ['A', 'B']), test('t2', 2, ['A'])],
  students,
  grades: [
    ...scores('t1', { ana: 5, ben: 7, cara: 9 }),
    ...scores('t2', { ana: 6, ben: 8, cara: 10 }),
  ],
  submissions: [],
  practice: [],
};

describe('Classroom skill groups', () => {
  it('groups each student by their own level, lowest first, with the evidence behind each', () => {
    const [a] = classSkills(input);
    expect(a?.standard.code).toBe('A');
    expect(a?.counts).toEqual({ reteach: 1, practice: 1, demonstrated: 1, not_enough: 1 });
    expect(a?.groups.reteach).toEqual([
      { studentId: ana, name: 'Ana Zayas', percent: 55, questions: 2 },
    ]);
    expect(a?.groups.practice.map((m) => m.percent)).toEqual([75]);
    expect(a?.groups.demonstrated.map((m) => m.name)).toEqual(['Cara Morales']);
    // Never graded: listed, never left out.
    expect(a?.groups.not_enough).toEqual([
      { studentId: dan, name: 'Dan Ortiz', percent: null, questions: 0 },
    ]);
    expect(a).toMatchObject({ questions: 6, assignments: 2 });
  });

  it('lists the standard with the most students needing reteaching first', () => {
    const skills = classSkills({
      ...input,
      assignments: [...input.assignments, test('t3', 3, ['C']), test('t4', 4, ['C'])],
      grades: [
        ...input.grades,
        ...scores('t3', { ana: 1, ben: 1, cara: 1 }),
        ...scores('t4', { ana: 1, ben: 1, cara: 1 }),
      ],
    });
    expect(skills.map((s) => [s.standard.code, s.counts.reteach])).toEqual([
      ['C', 3],
      ['A', 1],
      ['B', 0],
    ]);
  });

  it('puts the lowest first within a group, then by name', () => {
    const skills = classSkills({
      ...input,
      grades: [
        ...scores('t1', { ana: 2, ben: 6, cara: 2 }),
        ...scores('t2', { ana: 2, ben: 6, cara: 2 }),
      ],
    });
    expect(skills[0]?.groups.reteach.map((m) => m.name)).toEqual([
      'Ana Zayas',
      'Cara Morales',
      'Ben Acosta',
    ]);
  });

  it('counts only the roster: work of a student no longer in the class is left out', () => {
    const [a] = classSkills({ ...input, grades: [...input.grades, ...scores('t1', { gone: 0 })] });
    expect(Object.values(a?.counts ?? {}).reduce((sum, n) => sum + n, 0)).toBe(4);
  });

  it('shows a teacher first the standards with someone levelled, up to the limit', () => {
    const skills = classSkills(input);
    // B has one test each: nobody has enough evidence yet.
    expect(skills.find((s) => s.standard.code === 'B')?.counts.not_enough).toBe(4);
    expect(skillsNeedingAttention(skills, 5).map((s) => s.standard.code)).toEqual(['A']);
    expect(skillsNeedingAttention(classSkills({ ...input, students: [] }), 5)).toEqual([]);
  });
});
