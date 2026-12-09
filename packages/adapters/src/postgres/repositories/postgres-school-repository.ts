import type { Kysely } from 'kysely';
import { schoolNameKey, type School, type SchoolId } from '@thp/domain';
import type { SchoolNames, SchoolRepository } from '@thp/ports';
import { schoolMapper } from '../mappers/school-mappers.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

/** A school is its own scope. */
export class PostgresSchoolRepository implements SchoolRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(id: SchoolId): Promise<School | null> {
    const row = await this.db
      .selectFrom('schools')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : schoolMapper.fromRow(row);
  }

  save(school: School): Promise<void> {
    return upsert(this.db, 'schools', schoolMapper.toRow(school));
  }
}

/** Finds whether another school (not a sample one) already uses a name. */
export class PostgresSchoolNames implements SchoolNames {
  constructor(private readonly db: Kysely<Database>) {}

  async isTaken(name: string, except: SchoolId): Promise<boolean> {
    const row = await this.db
      .selectFrom('schools')
      .select('id')
      .where('name_key', '=', schoolNameKey(name))
      .where('id', '!=', except)
      .where((eb) =>
        eb.not(
          eb.exists(
            eb
              .selectFrom('sample_schools')
              .select('school_id')
              .whereRef('sample_schools.school_id', '=', 'schools.id'),
          ),
        ),
      )
      .limit(1)
      .executeTakeFirst();
    return row !== undefined;
  }
}
