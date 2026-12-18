import {
  err,
  ok,
  type Coaching,
  type GrowthGoal,
  type MaterialReview,
  type Reflection,
  type Result,
  type ReviewContent,
  type SchoolId,
  type UserId,
} from '@thp/domain';
import type {
  CoachRequest,
  DraftError,
  GrowthCoachCounts,
  GrowthCoachUsage,
  GrowthGoalRepository,
  MaterialReviewer,
  MaterialReviewRepository,
  ReflectionCoach,
  ReflectionRepository,
  ReviewRequest,
} from '@thp/ports';
import { someCoaching, someReviewContent } from '../fixtures.ts';
import { InMemoryScopedRepository } from './repositories.ts';

const newestFirst = <T extends { readonly createdAt: Date }>(rows: readonly T[]): T[] =>
  [...rows].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

export class InMemoryGrowthGoalRepository
  extends InMemoryScopedRepository<GrowthGoal>
  implements GrowthGoalRepository
{
  async listByOwner(schoolId: SchoolId, ownerId: UserId): Promise<readonly GrowthGoal[]> {
    return newestFirst(await this.listWhere(schoolId, (row) => row.ownerId === ownerId));
  }
}

export class InMemoryReflectionRepository
  extends InMemoryScopedRepository<Reflection>
  implements ReflectionRepository
{
  async listByOwner(schoolId: SchoolId, ownerId: UserId): Promise<readonly Reflection[]> {
    return newestFirst(await this.listWhere(schoolId, (row) => row.ownerId === ownerId));
  }
}

export class InMemoryMaterialReviewRepository
  extends InMemoryScopedRepository<MaterialReview>
  implements MaterialReviewRepository
{
  async listByOwner(schoolId: SchoolId, ownerId: UserId): Promise<readonly MaterialReview[]> {
    return newestFirst(await this.listWhere(schoolId, (row) => row.ownerId === ownerId));
  }
}

/** Counts the in-memory rows: teachers (each person once) with anything, goals, reflections and reviews. */
export class InMemoryGrowthCoachUsage implements GrowthCoachUsage {
  constructor(
    private readonly goals: InMemoryGrowthGoalRepository,
    private readonly reflections: InMemoryReflectionRepository,
    private readonly reviews: InMemoryMaterialReviewRepository,
  ) {}

  counts(): Promise<GrowthCoachCounts> {
    const goals = this.goals.all();
    const reflections = this.reflections.all();
    const reviews = this.reviews.all();
    const teachers = new Set([...goals, ...reflections, ...reviews].map((row) => row.ownerId));
    return Promise.resolve({
      teachers: teachers.size,
      goals: goals.length,
      reflections: reflections.length,
      reviews: reviews.length,
    });
  }
}

/** Coaches every reflection the same way (or fails), recording each request. */
export class FakeReflectionCoach implements ReflectionCoach {
  readonly requests: CoachRequest[] = [];

  constructor(private readonly failure: DraftError['code'] | null = null) {}

  coach(request: CoachRequest): Promise<Result<Coaching, DraftError>> {
    this.requests.push(request);
    return Promise.resolve(
      this.failure === null ? ok(someCoaching()) : err({ code: this.failure }),
    );
  }
}

/** Reviews every plan the same way (or fails), recording each request. */
export class FakeMaterialReviewer implements MaterialReviewer {
  readonly requests: ReviewRequest[] = [];

  constructor(private readonly failure: DraftError['code'] | null = null) {}

  review(request: ReviewRequest): Promise<Result<ReviewContent, DraftError>> {
    this.requests.push(request);
    return Promise.resolve(
      this.failure === null ? ok(someReviewContent()) : err({ code: this.failure }),
    );
  }
}
