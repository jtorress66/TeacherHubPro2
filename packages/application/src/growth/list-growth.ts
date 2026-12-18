import {
  byGoalOrder,
  classSkills,
  goalSuggestions,
  ok,
  tryNextList,
  type GoalSuggestion,
  type GrowthGoal,
  type LessonPlanId,
  type MaterialReview,
  type Reflection,
  type Result,
  type TryNextIdea,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  GrowthCoachCounts,
  GrowthCoachUsage,
  GrowthGoalRepository,
  LessonPlanRepository,
  MaterialReviewRepository,
  ReflectionRepository,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import type { UseCaseError } from '../errors.ts';
import { loadClassEvidence, type ClassEvidenceDeps } from '../students/class-evidence.ts';
import { coachingAsOf } from './reflections.ts';

export interface GrowthOverview {
  /** Active first, then achieved, then set aside; newest first within each. */
  readonly goals: readonly GrowthGoal[];
  /** Newest first. */
  readonly reflections: readonly Reflection[];
  readonly reviews: readonly MaterialReview[];
  readonly tryNext: readonly TryNextIdea[];
  readonly suggestions: readonly GoalSuggestion[];
  /** The teacher's own lesson plans, to reflect on or review. */
  readonly plans: readonly { readonly id: LessonPlanId; readonly title: string | null }[];
}

/**
 * TeacherHubPro 2.0: the teacher's own growth page. Only what they wrote is listed; goal ideas
 * come from their own classes' results, with no AI.
 */
export class ListGrowth {
  constructor(
    private readonly deps: ClassEvidenceDeps & {
      readonly growthGoals: GrowthGoalRepository;
      readonly reflections: ReflectionRepository;
      readonly materialReviews: MaterialReviewRepository;
      readonly lessonPlans: LessonPlanRepository;
      readonly classes: ClassRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: { readonly actor: User }): Promise<Result<GrowthOverview, UseCaseError>> {
    const { schoolId, id } = input.actor;
    const [goals, reflections, reviews, plans, classes] = await Promise.all([
      this.deps.growthGoals.listByOwner(schoolId, id),
      this.deps.reflections.listByOwner(schoolId, id),
      this.deps.materialReviews.listByOwner(schoolId, id),
      this.deps.lessonPlans.listByTeacher(schoolId, id),
      this.deps.classes.listByTeacher(schoolId, id),
    ]);
    const skills = await Promise.all(
      classes.map(async (cls) => ({
        classId: cls.id,
        className: cls.name,
        skills: classSkills(await loadClassEvidence(this.deps, cls)),
      })),
    );
    const now = this.deps.clock.now();
    return ok({
      goals: [...goals].sort(byGoalOrder),
      reflections: reflections.map((r) => coachingAsOf(r, now)),
      reviews,
      tryNext: tryNextList(reflections),
      suggestions: goalSuggestions(skills),
      plans: plans.map((plan) => ({ id: plan.id, title: plan.title })),
    });
  }
}

/** Counts only, for the super admin: never a goal, reflection or review itself. */
export class GetGrowthUsage {
  constructor(private readonly deps: { readonly growthCoachUsage: GrowthCoachUsage }) {}

  async execute(input: { readonly actor: User }): Promise<Result<GrowthCoachCounts, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    return ok(await this.deps.growthCoachUsage.counts());
  }
}
