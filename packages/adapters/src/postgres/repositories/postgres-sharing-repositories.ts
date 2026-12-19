import { sql, type Kysely, type Selectable, type SelectQueryBuilder } from 'kysely';
import {
  foldForSearch,
  type ResourceReport,
  type SchoolId,
  type SharedFilter,
  type SharedOrder,
  type SharedResource,
  type SharedResourceId,
  type SharedStatus,
  type UserId,
} from '@thp/domain';
import type { ResourceReportRepository, SharedResourceRepository } from '@thp/ports';
import { resourceReportMapper, sharedResourceMapper } from '../mappers/sharing-mappers.ts';
import type { Database, SharedResourcesTable } from '../schema.ts';

type SharedQuery = SelectQueryBuilder<
  Database,
  'shared_resources',
  Selectable<SharedResourcesTable>
>;

/** A LIKE pattern for text anywhere, with the wildcards in the text itself escaped. */
const containing = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/** What a school's teachers may open: shared with their school, or approved for everyone. */
const visibleTo = (query: SharedQuery, schoolId: SchoolId): SharedQuery =>
  query
    .where('status', '=', 'shared')
    .where((eb) => eb.or([eb('audience', '=', 'network'), eb('school_id', '=', schoolId)]));

function filtered(query: SharedQuery, filter: SharedFilter): SharedQuery {
  let q = query;
  if (filter.kind !== undefined) q = q.where('kind', '=', filter.kind);
  if (filter.subject !== undefined) q = q.where('subject', '=', filter.subject);
  if (filter.grade !== undefined) q = q.where('grade', '=', filter.grade);
  if (filter.language !== undefined) q = q.where('language', '=', filter.language);
  const standard = filter.standard?.trim() ?? '';
  if (standard !== '') {
    const pattern = containing(standard);
    q = q.where(
      sql<boolean>`exists (select 1 from jsonb_array_elements_text(standards) code where code ilike ${pattern})`,
    );
  }
  const text = foldForSearch(filter.text?.trim() ?? '');
  if (text !== '') q = q.where('search_text', 'like', containing(text));
  return q;
}

export class PostgresSharedResourceRepository implements SharedResourceRepository {
  constructor(private readonly db: Kysely<Database>) {}

  private select(): SharedQuery {
    return this.db.selectFrom('shared_resources').selectAll();
  }

  async findById(schoolId: SchoolId, id: SharedResourceId): Promise<SharedResource | null> {
    const row = await this.select()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : sharedResourceMapper.fromRow(row);
  }

  /** Saves the share; the copy count is changed only by `countCopy`. */
  async save(resource: SharedResource): Promise<void> {
    const row = sharedResourceMapper.toRow(resource);
    const changes: Omit<typeof row, 'copies'> & { copies?: number } = { ...row };
    delete changes.copies;
    await this.db
      .insertInto('shared_resources')
      .values(row)
      .onConflict((conflict) => conflict.column('id').doUpdateSet(changes))
      .execute();
  }

  async delete(schoolId: SchoolId, id: SharedResourceId): Promise<void> {
    await this.db
      .deleteFrom('shared_resources')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async findBySource(schoolId: SchoolId, sourceId: string): Promise<SharedResource | null> {
    const row = await this.select()
      .where('school_id', '=', schoolId)
      .where('source_id', '=', sourceId)
      .executeTakeFirst();
    return row === undefined ? null : sharedResourceMapper.fromRow(row);
  }

  async listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly SharedResource[]> {
    const rows = await this.select()
      .where('school_id', '=', schoolId)
      .where('teacher_id', '=', teacherId)
      .orderBy('created_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(sharedResourceMapper.fromRow);
  }

  async findVisible(schoolId: SchoolId, id: SharedResourceId): Promise<SharedResource | null> {
    const row = await visibleTo(this.select(), schoolId).where('id', '=', id).executeTakeFirst();
    return row === undefined ? null : sharedResourceMapper.fromRow(row);
  }

  async browse(
    schoolId: SchoolId,
    filter: SharedFilter,
    order: SharedOrder,
    limit: number,
  ): Promise<readonly SharedResource[]> {
    let query = filtered(visibleTo(this.select(), schoolId), filter);
    if (order === 'copies') query = query.orderBy('copies', 'desc');
    const rows = await query.orderBy('created_at', 'desc').orderBy('id').limit(limit).execute();
    return rows.map(sharedResourceMapper.fromRow);
  }

  async countCopy(id: SharedResourceId): Promise<void> {
    await this.db
      .updateTable('shared_resources')
      .set({ copies: sql`copies + 1` })
      .where('id', '=', id)
      .execute();
  }

  async findAny(id: SharedResourceId): Promise<SharedResource | null> {
    const row = await this.select().where('id', '=', id).executeTakeFirst();
    return row === undefined ? null : sharedResourceMapper.fromRow(row);
  }

  async listAll(status: SharedStatus | null, limit: number): Promise<readonly SharedResource[]> {
    let query = this.select();
    if (status !== null) query = query.where('status', '=', status);
    const rows = await query.orderBy('created_at', 'desc').orderBy('id').limit(limit).execute();
    return rows.map(sharedResourceMapper.fromRow);
  }
}

export class PostgresResourceReportRepository implements ResourceReportRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async save(report: ResourceReport): Promise<void> {
    const row = resourceReportMapper.toRow(report);
    await this.db
      .insertInto('shared_resource_reports')
      .values(row)
      .onConflict((conflict) => conflict.column('id').doUpdateSet(row))
      .execute();
  }

  async hasReported(resourceId: SharedResourceId, reporterId: UserId): Promise<boolean> {
    const row = await this.db
      .selectFrom('shared_resource_reports')
      .select('id')
      .where('resource_id', '=', resourceId)
      .where('reporter_id', '=', reporterId)
      .executeTakeFirst();
    return row !== undefined;
  }

  async listAll(limit: number): Promise<readonly ResourceReport[]> {
    const rows = await this.db
      .selectFrom('shared_resource_reports')
      .selectAll()
      .orderBy('created_at', 'desc')
      .orderBy('id')
      .limit(limit)
      .execute();
    return rows.map(resourceReportMapper.fromRow);
  }

  async deleteForResource(resourceId: SharedResourceId): Promise<void> {
    await this.db
      .deleteFrom('shared_resource_reports')
      .where('resource_id', '=', resourceId)
      .execute();
  }
}
