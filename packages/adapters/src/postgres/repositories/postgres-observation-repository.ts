import type { Kysely } from 'kysely';
import type { Observation, ObservationId, SchoolId, StudentId, UserId } from '@thp/domain';
import type { ObservationRepository } from '@thp/ports';
import { observationMapper } from '../mappers/observation-mapper.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresObservationRepository implements ObservationRepository {
  constructor(private readonly db: Kysely<Database>) {}

  save(observation: Observation): Promise<void> {
    return upsert(this.db, 'observations', observationMapper.toRow(observation));
  }

  async find(schoolId: SchoolId, id: ObservationId, authorId: UserId): Promise<Observation | null> {
    const row = await this.db
      .selectFrom('observations')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .where('author_id', '=', authorId)
      .executeTakeFirst();
    return row === undefined ? null : observationMapper.fromRow(row);
  }

  async listFor(
    schoolId: SchoolId,
    studentId: StudentId,
    authorId: UserId,
  ): Promise<readonly Observation[]> {
    const rows = await this.db
      .selectFrom('observations')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('student_id', '=', studentId)
      .where('author_id', '=', authorId)
      .orderBy('seen_on', 'desc')
      .orderBy('written_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(observationMapper.fromRow);
  }

  async delete(schoolId: SchoolId, id: ObservationId, authorId: UserId): Promise<boolean> {
    const result = await this.db
      .deleteFrom('observations')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .where('author_id', '=', authorId)
      .executeTakeFirst();
    return result.numDeletedRows > 0n;
  }
}
