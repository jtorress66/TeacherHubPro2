import type { StudentId } from '../shared/ids.ts';
import type { ClassSkill } from '../standards/class-skills.ts';
import { skillLevels, type SkillLevel } from '../standards/student-skills.ts';
import { familyCardLimits, type FamilyCard } from './family-card.ts';

/**
 * How a family reads their child's progress on a skill: encouraging words from the same fixed
 * rules on confirmed grades as the teacher's levels, never a group name or a comparison.
 */
export const familyProgressWords = [
  'shows_it',
  'almost_there',
  'working_on_it',
  'just_started',
] as const;
export type FamilyProgress = (typeof familyProgressWords)[number];

const wordFor: Readonly<Record<SkillLevel, FamilyProgress>> = {
  demonstrated: 'shows_it',
  practice: 'almost_there',
  reteach: 'working_on_it',
  not_enough: 'just_started',
};

export const familyProgressOf = (level: SkillLevel): FamilyProgress => wordFor[level];

/** A shared card with the child's progress on its skill. */
export interface FamilyLearning {
  readonly card: FamilyCard;
  readonly progress: FamilyProgress;
}

const levelOf = (skill: ClassSkill | undefined, studentId: StudentId): SkillLevel =>
  skill === undefined
    ? 'not_enough'
    : (skillLevels.find((level) => skill.groups[level].some((m) => m.studentId === studentId)) ??
      'not_enough');

/**
 * What a family sees their child learning: the class's shared cards, newest shared first and
 * only a handful, each with the child's progress from confirmed results.
 */
export function familyLearning(
  cards: readonly FamilyCard[],
  skills: readonly ClassSkill[],
  studentId: StudentId,
): FamilyLearning[] {
  const shared = cards.flatMap((card) =>
    card.sharedAt === null ? [] : [{ card, at: card.sharedAt }],
  );
  return shared
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, familyCardLimits.shown)
    .map(({ card }) => ({
      card,
      progress: familyProgressOf(
        levelOf(
          skills.find((skill) => skill.standard.code === card.standard),
          studentId,
        ),
      ),
    }));
}
