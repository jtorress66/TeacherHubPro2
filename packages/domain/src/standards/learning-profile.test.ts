import { describe, expect, it } from 'vitest';
import type { AssignmentId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import { describeStandard } from './standard-info.ts';
import { learningProfile } from './learning-profile.ts';
import { standardGrowth } from './student-skills.ts';
import type { SkillAssignment, SkillLevel, StudentSkill } from './student-skills.ts';

const skill = (code: string, level: SkillLevel, percent: number | null): StudentSkill => ({
  standard: describeStandard(code),
  level,
  percent,
  questions: 4,
  assignments: [],
  practice: { games: 0, answered: 0, percent: null },
});

describe('a learning profile', () => {
  it('lists strengths strongest first and what the student is working on, reteaching first', () => {
    const profile = learningProfile([
      skill('A', 'demonstrated', 82),
      skill('B', 'practice', 74),
      skill('C', 'reteach', 40),
      skill('D', 'demonstrated', 95),
      skill('E', 'reteach', 55),
      skill('F', 'not_enough', null),
    ]);

    expect(profile.strengths.map((s) => s.standard.code)).toEqual(['D', 'A']);
    expect(profile.workingOn.map((s) => s.standard.code)).toEqual(['C', 'E', 'B']);
    expect(profile.counts).toEqual({ demonstrated: 2, inProgress: 3, notEnough: 1 });
  });

  it('shows at most six of each', () => {
    const many = Array.from({ length: 8 }, (_, i) =>
      skill(`S${String(i)}`, 'demonstrated', 90 + i),
    );
    const profile = learningProfile(many);
    expect(profile.strengths).toHaveLength(6);
    expect(profile.strengths[0]?.standard.code).toBe('S7');
    expect(profile.counts.demonstrated).toBe(8);
  });
});

const quiz = (id: string, day: number | null, standards: readonly string[]): SkillAssignment => ({
  id: id as AssignmentId,
  title: `Quiz ${id}`,
  points: 10,
  dueDate: day === null ? null : (`2026-12-${String(day).padStart(2, '0')}` as LocalDate),
  standards,
  questions: [],
});

describe('a standard’s growth line', () => {
  it('is the student’s percent on each confirmed assignment, oldest first', () => {
    const growth = standardGrowth('NF', {
      assignments: [quiz('c', 20, ['NF']), quiz('a', 2, ['NF']), quiz('b', null, ['NF'])],
      grades: [
        { assignmentId: 'a' as AssignmentId, status: 'graded', score: 4 },
        { assignmentId: 'b' as AssignmentId, status: 'late', score: 6 },
        { assignmentId: 'c' as AssignmentId, status: 'graded', score: 9 },
      ],
      submissions: [],
      practice: [],
    });

    // Undated work counts as the oldest, as for the levels.
    expect(growth).toEqual([
      { assignmentId: 'b', title: 'Quiz b', dueDate: null, percent: 60 },
      { assignmentId: 'a', title: 'Quiz a', dueDate: '2026-12-02', percent: 40 },
      { assignmentId: 'c', title: 'Quiz c', dueDate: '2026-12-20', percent: 90 },
    ]);
  });

  it('leaves out work on other standards and work without a confirmed grade', () => {
    expect(
      standardGrowth('NF', {
        assignments: [quiz('a', 2, ['NF']), quiz('b', 3, ['OA']), quiz('c', 4, ['NF'])],
        grades: [
          { assignmentId: 'a' as AssignmentId, status: 'pending', score: null },
          { assignmentId: 'b' as AssignmentId, status: 'graded', score: 9 },
          { assignmentId: 'c' as AssignmentId, status: 'missing', score: null },
        ],
        submissions: [],
        practice: [],
      }),
    ).toEqual([]);
  });
});
