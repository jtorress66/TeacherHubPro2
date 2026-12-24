import type { Kysely } from 'kysely';
import type { OwnStandard, SchoolId, SchoolStandards, UserId } from '@thp/domain';
import type { SchoolStandardsRepository } from '@thp/ports';
import type { Database } from '../schema.ts';

export class PostgresSchoolStandardsRepository implements SchoolStandardsRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async save(list: SchoolStandards): Promise<void> {
    const values = {
      name: list.name,
      standards: JSON.stringify(list.standards),
      confirmed_by: list.confirmedBy,
      confirmed_at: list.confirmedAt,
    };
    await this.db
      .insertInto('school_standards')
      .values({ school_id: list.schoolId, ...values })
      .onConflict((conflict) => conflict.column('school_id').doUpdateSet(values))
      .execute();
  }

  async find(schoolId: SchoolId): Promise<SchoolStandards | null> {
    const row = await this.db
      .selectFrom('school_standards')
      .selectAll()
      .where('school_id', '=', schoolId)
      .executeTakeFirst();
    if (row === undefined) return null;
    return {
      schoolId: row.school_id as SchoolId,
      name: row.name,
      standards: row.standards as readonly OwnStandard[],
      confirmedBy: row.confirmed_by as UserId,
      confirmedAt: row.confirmed_at,
    };
  }

  async remove(schoolId: SchoolId): Promise<void> {
    await this.db.deleteFrom('school_standards').where('school_id', '=', schoolId).execute();
  }
}
