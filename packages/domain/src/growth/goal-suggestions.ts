import type { ClassSkill } from '../standards/class-skills.ts';
import type { StandardInfo } from '../standards/standards-list.ts';
import type { ClassId } from '../shared/ids.ts';
import type { GrowthFocus } from './growth-goal.ts';

/** How many goal ideas the growth page shows. */
export const maxGoalSuggestions = 3;

/** A class's skills, as its skills page shows them. */
export interface ClassSkillSummary {
  readonly classId: ClassId;
  readonly className: string;
  readonly skills: readonly (Pick<ClassSkill, 'counts'> & {
    readonly standard: Pick<StandardInfo, 'code' | 'description'>;
  })[];
}

/** A goal idea from the teacher's own class results. */
export type GoalSuggestion =
  | {
      readonly kind: 'reteach';
      readonly focus: Extract<GrowthFocus, 'differentiation'>;
      readonly classId: ClassId;
      readonly className: string;
      readonly standard: Pick<StandardInfo, 'code' | 'description'>;
      /** Students needing reteaching, out of those with a level. */
      readonly needing: number;
      readonly of: number;
    }
  | { readonly kind: 'no_evidence'; readonly focus: Extract<GrowthFocus, 'assessment'> };

/**
 * Goal ideas, with no AI: a standard where at least two students and at least a third of those
 * with a level need reteaching suggests differentiation (the largest shares first). Classes with
 * no standards evidence at all suggest checking understanding with standards-tagged work.
 */
export function goalSuggestions(classes: readonly ClassSkillSummary[]): GoalSuggestion[] {
  if (classes.length === 0) return [];
  const reteach = classes.flatMap((cls) =>
    cls.skills.flatMap((skill) => {
      const { reteach: needing, practice, demonstrated } = skill.counts;
      const of = needing + practice + demonstrated;
      return needing >= 2 && needing * 3 >= of
        ? [
            {
              kind: 'reteach' as const,
              focus: 'differentiation' as const,
              classId: cls.classId,
              className: cls.className,
              standard: { code: skill.standard.code, description: skill.standard.description },
              needing,
              of,
            },
          ]
        : [];
    }),
  );
  if (reteach.length > 0) {
    return reteach
      .sort((a, b) => b.needing / b.of - a.needing / a.of || b.needing - a.needing)
      .slice(0, maxGoalSuggestions);
  }
  return classes.every((cls) => cls.skills.length === 0)
    ? [{ kind: 'no_evidence', focus: 'assessment' }]
    : [];
}
