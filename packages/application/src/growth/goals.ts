import {
  ok,
  newGoal,
  setGoalStatus,
  type GoalInput,
  type GoalStatus,
  type GrowthGoal,
  type GrowthGoalId,
  type Result,
  type User,
} from '@thp/domain';
import type { Clock, GrowthGoalRepository, IdGenerator } from '@thp/ports';
import type { UseCaseError } from '../errors.ts';
import { owned } from './growth-access.ts';

interface GoalDeps {
  readonly growthGoals: GrowthGoalRepository;
  readonly clock: Clock;
}

const activeCount = async (deps: GoalDeps, actor: User): Promise<number> =>
  (await deps.growthGoals.listByOwner(actor.schoolId, actor.id)).filter(
    (goal) => goal.status === 'active',
  ).length;

/** TeacherHubPro 2.0: a teacher sets one of their own growth goals (at most three active). */
export class CreateGoal {
  constructor(private readonly deps: GoalDeps & { readonly ids: IdGenerator }) {}

  async execute(input: {
    readonly actor: User;
    readonly input: GoalInput;
  }): Promise<Result<GrowthGoal, UseCaseError>> {
    const { actor } = input;
    const goal = newGoal(
      { id: this.deps.ids.next() as GrowthGoalId, schoolId: actor.schoolId, ownerId: actor.id },
      input.input,
      await activeCount(this.deps, actor),
      this.deps.clock.now(),
    );
    if (!goal.ok) return goal;
    await this.deps.growthGoals.save(goal.value);
    return goal;
  }
}

/** Marks one of the teacher's goals achieved, set aside, or active again. */
export class SetGoalStatus {
  constructor(private readonly deps: GoalDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly goalId: GrowthGoalId;
    readonly status: GoalStatus;
  }): Promise<Result<GrowthGoal, UseCaseError>> {
    const { actor } = input;
    const goal = owned(await this.deps.growthGoals.findById(actor.schoolId, input.goalId), actor);
    if (!goal.ok) return goal;
    const changed = setGoalStatus(
      goal.value,
      input.status,
      await activeCount(this.deps, actor),
      this.deps.clock.now(),
    );
    if (!changed.ok) return changed;
    await this.deps.growthGoals.save(changed.value);
    return changed;
  }
}

/** Deletes one of the teacher's goals; reflections linked to it keep their text. */
export class DeleteGoal {
  constructor(private readonly deps: Pick<GoalDeps, 'growthGoals'>) {}

  async execute(input: {
    readonly actor: User;
    readonly goalId: GrowthGoalId;
  }): Promise<Result<true, UseCaseError>> {
    const { actor } = input;
    const goal = owned(await this.deps.growthGoals.findById(actor.schoolId, input.goalId), actor);
    if (!goal.ok) return goal;
    await this.deps.growthGoals.delete(actor.schoolId, goal.value.id);
    return ok(true);
  }
}
