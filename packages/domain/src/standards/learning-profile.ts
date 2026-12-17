import type { StudentSkill } from './student-skills.ts';

/** How many strengths and standards being worked on a profile shows. */
export const profileListSize = 6;

/** The headline of a student's learning profile, from their confirmed skill levels only. */
export interface LearningProfile {
  /** Demonstrated standards, strongest first. */
  readonly strengths: readonly StudentSkill[];
  /** Needs reteaching first, then needs practice; lowest first within each. */
  readonly workingOn: readonly StudentSkill[];
  readonly counts: {
    readonly demonstrated: number;
    readonly inProgress: number;
    readonly notEnough: number;
  };
}

const byPercent = (direction: 1 | -1) => (a: StudentSkill, b: StudentSkill) =>
  direction * ((a.percent ?? 0) - (b.percent ?? 0));

/** Strengths and what the student is working on: a summary of levels, nothing estimated. */
export function learningProfile(skills: readonly StudentSkill[]): LearningProfile {
  const at = (level: StudentSkill['level']) => skills.filter((s) => s.level === level);
  const demonstrated = at('demonstrated');
  const reteach = at('reteach');
  const practice = at('practice');
  return {
    strengths: [...demonstrated].sort(byPercent(-1)).slice(0, profileListSize),
    workingOn: [...[...reteach].sort(byPercent(1)), ...[...practice].sort(byPercent(1))].slice(
      0,
      profileListSize,
    ),
    counts: {
      demonstrated: demonstrated.length,
      inProgress: reteach.length + practice.length,
      notEnough: at('not_enough').length,
    },
  };
}
