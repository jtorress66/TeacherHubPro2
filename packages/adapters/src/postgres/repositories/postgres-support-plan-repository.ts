import type { Kysely } from 'kysely';
import type { ClassId, SchoolId, SupportPlan, SupportPlanId } from '@thp/domain';
import type { SupportPlanRepository } from '@thp/ports';
import { supportPlanMapper } from '../mappers/support-plan-mapper.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresSupportPlanRepository implements SupportPlanRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(schoolId: SchoolId, id: SupportPlanId): Promise<SupportPlan | null> {
    const row = await this.db
      .selectFrom('support_plans')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : supportPlanMapper.fromRow(row);
  }

  async findByIds(
    schoolId: SchoolId,
    ids: readonly SupportPlanId[],
  ): Promise<readonly SupportPlan[]> {
    if (ids.length === 0) return [];
    const rows = await this.db
      .selectFrom('support_plans')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', 'in', ids)
      .execute();
    return rows.map(supportPlanMapper.fromRow);
  }

  save(plan: SupportPlan): Promise<void> {
    return upsert(this.db, 'support_plans', supportPlanMapper.toRow(plan));
  }

  async listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly SupportPlan[]> {
    const rows = await this.db
      .selectFrom('support_plans')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('class_id', '=', classId)
      .orderBy('approved_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(supportPlanMapper.fromRow);
  }
}
