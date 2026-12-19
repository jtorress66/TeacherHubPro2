import type { Kysely } from 'kysely';
import type { Pilot, PilotId, SchoolId } from '@thp/domain';
import type { PilotRepository } from '@thp/ports';
import { pilotMapper } from '../mappers/pilot-mappers.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresPilotRepository implements PilotRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(schoolId: SchoolId, id: PilotId): Promise<Pilot | null> {
    const row = await this.db
      .selectFrom('pilots')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : pilotMapper.fromRow(row);
  }

  save(pilot: Pilot): Promise<void> {
    return upsert(this.db, 'pilots', pilotMapper.toRow(pilot));
  }

  async delete(schoolId: SchoolId, id: PilotId): Promise<void> {
    await this.db
      .deleteFrom('pilots')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly Pilot[]> {
    const rows = await this.db
      .selectFrom('pilots')
      .selectAll()
      .where('school_id', '=', schoolId)
      .orderBy('created_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(pilotMapper.fromRow);
  }

  async listAll(limit: number): Promise<readonly Pilot[]> {
    const rows = await this.db
      .selectFrom('pilots')
      .selectAll()
      .orderBy('created_at', 'desc')
      .orderBy('id')
      .limit(limit)
      .execute();
    return rows.map(pilotMapper.fromRow);
  }
}
