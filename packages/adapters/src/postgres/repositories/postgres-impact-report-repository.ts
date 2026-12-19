import type { Kysely } from 'kysely';
import type { ImpactReport, ImpactReportId, SchoolId } from '@thp/domain';
import type { ImpactReportRepository } from '@thp/ports';
import { impactReportMapper } from '../mappers/impact-mappers.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresImpactReportRepository implements ImpactReportRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(schoolId: SchoolId, id: ImpactReportId): Promise<ImpactReport | null> {
    const row = await this.db
      .selectFrom('impact_reports')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : impactReportMapper.fromRow(row);
  }

  async findByShareHash(tokenHash: string): Promise<ImpactReport | null> {
    const row = await this.db
      .selectFrom('impact_reports')
      .selectAll()
      .where('share_token_hash', '=', tokenHash)
      .executeTakeFirst();
    return row === undefined ? null : impactReportMapper.fromRow(row);
  }

  save(report: ImpactReport): Promise<void> {
    return upsert(this.db, 'impact_reports', impactReportMapper.toRow(report));
  }

  async delete(schoolId: SchoolId, id: ImpactReportId): Promise<void> {
    await this.db
      .deleteFrom('impact_reports')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly ImpactReport[]> {
    const rows = await this.db
      .selectFrom('impact_reports')
      .selectAll()
      .where('school_id', '=', schoolId)
      .orderBy('published_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(impactReportMapper.fromRow);
  }

  async listAll(limit: number): Promise<readonly ImpactReport[]> {
    const rows = await this.db
      .selectFrom('impact_reports')
      .selectAll()
      .orderBy('published_at', 'desc')
      .orderBy('id')
      .limit(limit)
      .execute();
    return rows.map(impactReportMapper.fromRow);
  }
}
