import type { Kysely } from 'kysely';
import type {
  GrowthGoal,
  GrowthGoalId,
  MaterialReview,
  MaterialReviewId,
  Reflection,
  ReflectionId,
  SchoolId,
  UserId,
} from '@thp/domain';
import type {
  GrowthCoachCounts,
  GrowthCoachUsage,
  GrowthGoalRepository,
  MaterialReviewRepository,
  ReflectionRepository,
} from '@thp/ports';
import {
  growthGoalMapper,
  materialReviewMapper,
  reflectionMapper,
} from '../mappers/growth-mappers.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresGrowthGoalRepository implements GrowthGoalRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(schoolId: SchoolId, id: GrowthGoalId): Promise<GrowthGoal | null> {
    const row = await this.db
      .selectFrom('growth_goals')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : growthGoalMapper.fromRow(row);
  }

  save(goal: GrowthGoal): Promise<void> {
    return upsert(this.db, 'growth_goals', growthGoalMapper.toRow(goal));
  }

  async delete(schoolId: SchoolId, id: GrowthGoalId): Promise<void> {
    await this.db
      .deleteFrom('growth_goals')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listByOwner(schoolId: SchoolId, ownerId: UserId): Promise<readonly GrowthGoal[]> {
    const rows = await this.db
      .selectFrom('growth_goals')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('owner_id', '=', ownerId)
      .orderBy('created_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(growthGoalMapper.fromRow);
  }
}

export class PostgresReflectionRepository implements ReflectionRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(schoolId: SchoolId, id: ReflectionId): Promise<Reflection | null> {
    const row = await this.db
      .selectFrom('reflections')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : reflectionMapper.fromRow(row);
  }

  save(reflection: Reflection): Promise<void> {
    return upsert(this.db, 'reflections', reflectionMapper.toRow(reflection));
  }

  async delete(schoolId: SchoolId, id: ReflectionId): Promise<void> {
    await this.db
      .deleteFrom('reflections')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listByOwner(schoolId: SchoolId, ownerId: UserId): Promise<readonly Reflection[]> {
    const rows = await this.db
      .selectFrom('reflections')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('owner_id', '=', ownerId)
      .orderBy('created_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(reflectionMapper.fromRow);
  }
}

export class PostgresMaterialReviewRepository implements MaterialReviewRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(schoolId: SchoolId, id: MaterialReviewId): Promise<MaterialReview | null> {
    const row = await this.db
      .selectFrom('material_reviews')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : materialReviewMapper.fromRow(row);
  }

  save(review: MaterialReview): Promise<void> {
    return upsert(this.db, 'material_reviews', materialReviewMapper.toRow(review));
  }

  async delete(schoolId: SchoolId, id: MaterialReviewId): Promise<void> {
    await this.db
      .deleteFrom('material_reviews')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listByOwner(schoolId: SchoolId, ownerId: UserId): Promise<readonly MaterialReview[]> {
    const rows = await this.db
      .selectFrom('material_reviews')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('owner_id', '=', ownerId)
      .orderBy('created_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(materialReviewMapper.fromRow);
  }
}

/** Counts only, across every school; it never selects a column a teacher wrote. */
export class PostgresGrowthCoachUsage implements GrowthCoachUsage {
  constructor(private readonly db: Kysely<Database>) {}

  private async total(table: 'growth_goals' | 'reflections' | 'material_reviews') {
    const row = await this.db
      .selectFrom(table)
      .select((eb) => eb.fn.countAll<string>().as('count'))
      .executeTakeFirstOrThrow();
    return Number(row.count);
  }

  async counts(): Promise<GrowthCoachCounts> {
    const owners = (table: 'growth_goals' | 'reflections' | 'material_reviews') =>
      this.db.selectFrom(table).select('owner_id');
    const [goals, reflections, reviews, teachers] = await Promise.all([
      this.total('growth_goals'),
      this.total('reflections'),
      this.total('material_reviews'),
      this.db
        .selectFrom(
          owners('growth_goals')
            .union(owners('reflections'))
            .union(owners('material_reviews'))
            .as('owners'),
        )
        .select((eb) => eb.fn.countAll<string>().as('count'))
        .executeTakeFirstOrThrow(),
    ]);
    return { teachers: Number(teachers.count), goals, reflections, reviews };
  }
}
