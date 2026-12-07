import type { Kysely, Selectable } from 'kysely';
import {
  generationSourceStatuses,
  type GenerationId,
  type GenerationSourceStatus,
  type GenerationSources,
  type SchoolId,
  type Source,
  type UserId,
} from '@thp/domain';
import type { GenerationSourcesRepository, SourceCache } from '@thp/ports';
import { oneOf } from '../mappers/columns.ts';
import type { Database, GenerationSourcesTable } from '../schema.ts';

/** Links stored as JSON: only well-formed ones are read back. */
const sourcesOf = (value: unknown): Source[] =>
  Array.isArray(value)
    ? value.flatMap((item: unknown) => {
        const { url, title, site } = (item ?? {}) as Record<string, unknown>;
        return typeof url === 'string' && typeof title === 'string' && typeof site === 'string'
          ? [{ url, title, site }]
          : [];
      })
    : [];

const statementsOf = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const fromRow = (row: Selectable<GenerationSourcesTable>): GenerationSources => ({
  generationId: row.generation_id as GenerationId,
  schoolId: row.school_id as SchoolId,
  teacherId: row.teacher_id as UserId,
  status: oneOf<GenerationSourceStatus>(
    generationSourceStatuses,
    row.status,
    'generation_sources.status',
  ),
  sources: sourcesOf(row.sources),
  unconfirmed: statementsOf(row.unconfirmed),
  fresh: row.fresh,
  createdAt: row.created_at,
});

export class PostgresSourceStore implements GenerationSourcesRepository, SourceCache {
  constructor(private readonly db: Kysely<Database>) {}

  async find(generationId: GenerationId): Promise<GenerationSources | null> {
    const row = await this.db
      .selectFrom('generation_sources')
      .selectAll()
      .where('generation_id', '=', generationId)
      .executeTakeFirst();
    return row === undefined ? null : fromRow(row);
  }

  async save(record: GenerationSources): Promise<void> {
    const row = {
      generation_id: record.generationId,
      school_id: record.schoolId,
      teacher_id: record.teacherId,
      status: record.status,
      sources: JSON.stringify(record.sources),
      unconfirmed: JSON.stringify(record.unconfirmed),
      fresh: record.fresh,
      created_at: record.createdAt,
    };
    await this.db
      .insertInto('generation_sources')
      .values(row)
      .onConflict((conflict) =>
        conflict.column('generation_id').doUpdateSet({
          status: row.status,
          sources: row.sources,
          unconfirmed: row.unconfirmed,
          fresh: row.fresh,
          created_at: row.created_at,
        }),
      )
      .execute();
  }

  async countFreshSince(teacherId: UserId, since: Date): Promise<number> {
    const row = await this.db
      .selectFrom('generation_sources')
      .select((eb) => eb.fn.countAll<string>().as('count'))
      .where('teacher_id', '=', teacherId)
      .where('fresh', '=', true)
      .where('created_at', '>=', since)
      .executeTakeFirst();
    return Number(row?.count ?? 0);
  }

  async get(key: string, newerThan: Date): Promise<readonly Source[] | null> {
    const row = await this.db
      .selectFrom('source_cache')
      .select('sources')
      .where('key', '=', key)
      .where('found_at', '>=', newerThan)
      .executeTakeFirst();
    return row === undefined ? null : sourcesOf(row.sources);
  }

  async put(key: string, sources: readonly Source[], at: Date): Promise<void> {
    const json = JSON.stringify(sources);
    await this.db
      .insertInto('source_cache')
      .values({ key, sources: json, found_at: at })
      .onConflict((conflict) => conflict.column('key').doUpdateSet({ sources: json, found_at: at }))
      .execute();
  }
}
