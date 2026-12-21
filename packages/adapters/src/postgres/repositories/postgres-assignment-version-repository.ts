import type { Kysely } from 'kysely';
import type { AssignmentId, AssignmentVersion, AssignmentVersionId, SchoolId } from '@thp/domain';
import type { AssignmentVersionRepository } from '@thp/ports';
import { assignmentVersionMapper } from '../mappers/assignment-version-mapper.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresAssignmentVersionRepository implements AssignmentVersionRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(schoolId: SchoolId, id: AssignmentVersionId): Promise<AssignmentVersion | null> {
    const row = await this.db
      .selectFrom('assignment_versions')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : assignmentVersionMapper.fromRow(row);
  }

  save(version: AssignmentVersion): Promise<void> {
    return upsert(this.db, 'assignment_versions', assignmentVersionMapper.toRow(version));
  }

  async delete(schoolId: SchoolId, id: AssignmentVersionId): Promise<void> {
    await this.db
      .deleteFrom('assignment_versions')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listByAssignment(
    schoolId: SchoolId,
    assignmentId: AssignmentId,
  ): Promise<readonly AssignmentVersion[]> {
    const rows = await this.db
      .selectFrom('assignment_versions')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('assignment_id', '=', assignmentId)
      .orderBy('approved_at', 'asc')
      .orderBy('id')
      .execute();
    return rows.map(assignmentVersionMapper.fromRow);
  }
}
