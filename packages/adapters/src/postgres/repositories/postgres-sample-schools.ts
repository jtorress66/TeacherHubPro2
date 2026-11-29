import { sql, type Kysely, type Selectable } from 'kysely';
import type { SampleSchool, SchoolId } from '@thp/domain';
import type { SampleSchoolRepository } from '@thp/ports';
import type { Database, SampleSchoolsTable } from '../schema.ts';

const toSample = (row: Selectable<SampleSchoolsTable>): SampleSchool => ({
  schoolId: row.school_id as SchoolId,
  startedAt: row.started_at,
  endsAt: row.ends_at,
  aiTriesUsed: row.ai_tries_used,
});

export class PostgresSampleSchoolRepository implements SampleSchoolRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async find(schoolId: SchoolId): Promise<SampleSchool | null> {
    const row = await this.db
      .selectFrom('sample_schools')
      .selectAll()
      .where('school_id', '=', schoolId)
      .executeTakeFirst();
    return row === undefined ? null : toSample(row);
  }

  async list(): Promise<readonly SampleSchool[]> {
    const rows = await this.db
      .selectFrom('sample_schools')
      .selectAll()
      .orderBy('started_at')
      .execute();
    return rows.map(toSample);
  }

  async save(sample: SampleSchool): Promise<void> {
    const row = {
      school_id: sample.schoolId,
      started_at: sample.startedAt,
      ends_at: sample.endsAt,
      ai_tries_used: sample.aiTriesUsed,
    };
    await this.db
      .insertInto('sample_schools')
      .values(row)
      .onConflict((conflict) => conflict.column('school_id').doUpdateSet(row))
      .execute();
  }

  /** One conditional update, so two tries at once cannot both pass the limit. */
  async useAiTries(schoolId: SchoolId, count: number, limit: number): Promise<boolean> {
    const result = await this.db
      .updateTable('sample_schools')
      .set({ ai_tries_used: sql<number>`ai_tries_used + ${count}` })
      .where('school_id', '=', schoolId)
      .where(sql<boolean>`ai_tries_used + ${count} <= ${limit}`)
      .executeTakeFirst();
    return result.numUpdatedRows === 1n;
  }

  async listOver(now: Date): Promise<readonly SchoolId[]> {
    const rows = await this.db
      .selectFrom('sample_schools')
      .select('school_id')
      .where('ends_at', '<=', now)
      .orderBy('ends_at')
      .execute();
    return rows.map((row) => row.school_id as SchoolId);
  }
}
