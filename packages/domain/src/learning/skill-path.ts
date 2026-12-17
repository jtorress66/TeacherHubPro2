import type { StudentId } from '../shared/ids.ts';
import type { ClassSkill } from '../standards/class-skills.ts';
import { skillLevels, type SkillLevel } from '../standards/student-skills.ts';

/**
 * TeacherHubPro 2.0: a learning path suggested from a student's skill levels. Reteach rebuilds
 * what they need reteaching, practice gives more tries at grade level, stretch goes past it.
 */
export const pathFocuses = ['reteach', 'practice', 'stretch'] as const;
export type PathFocus = (typeof pathFocuses)[number];

export const isPathFocus = (value: unknown): value is PathFocus =>
  typeof value === 'string' && (pathFocuses as readonly string[]).includes(value);

/** Where each kind of path starts on the 1 to 5 scale (3 is on grade level). */
export const focusLevels: Readonly<Record<PathFocus, number>> = {
  reteach: 2,
  practice: 3,
  stretch: 4,
};

/** Skill paths are short and focused. */
export const skillPathLessons = 4;
export const maxPathStandards = 3;

/** A standard a path covers: its code and, when known, its official description. */
export interface PathStandard {
  readonly code: string;
  readonly description: string | null;
}

export interface SkillPathFocus {
  readonly focus: PathFocus;
  readonly standards: readonly PathStandard[];
}

type Levelled = Exclude<SkillLevel, 'not_enough'>;

const focusOfLevel: Readonly<Record<Levelled, PathFocus>> = {
  reteach: 'reteach',
  practice: 'practice',
  demonstrated: 'stretch',
};

/** The levels from the most help needed to the least. */
const byNeed = skillLevels.filter((level): level is Levelled => level !== 'not_enough');

export interface LevelledStandard {
  readonly standard: PathStandard;
  readonly level: SkillLevel;
  readonly percent: number | null;
}

/**
 * The path a student's levels call for: their lowest level decides the kind, and it covers up to
 * three standards at that level, lowest score first. Nothing without enough evidence.
 */
export function pathFocus(skills: readonly LevelledStandard[]): SkillPathFocus | null {
  for (const level of byNeed) {
    const at = skills
      .filter((skill) => skill.level === level)
      .toSorted(
        (a, b) =>
          (a.percent ?? 0) - (b.percent ?? 0) || a.standard.code.localeCompare(b.standard.code),
      );
    if (at.length === 0) continue;
    return {
      focus: focusOfLevel[level],
      standards: at.slice(0, maxPathStandards).map(({ standard }) => ({
        code: standard.code,
        description: standard.description,
      })),
    };
  }
  return null;
}

/** Each levelled student's suggested path, from the class's skill groups. */
export function classPathFocuses(
  skills: readonly ClassSkill[],
): ReadonlyMap<StudentId, SkillPathFocus> {
  const byStudent = new Map<StudentId, LevelledStandard[]>();
  for (const skill of skills) {
    for (const level of skillLevels) {
      for (const member of skill.groups[level]) {
        const mine = byStudent.get(member.studentId) ?? [];
        mine.push({ standard: skill.standard, level, percent: member.percent });
        byStudent.set(member.studentId, mine);
      }
    }
  }
  const found = new Map<StudentId, SkillPathFocus>();
  for (const [studentId, mine] of byStudent) {
    const focus = pathFocus(mine);
    if (focus !== null) found.set(studentId, focus);
  }
  return found;
}
