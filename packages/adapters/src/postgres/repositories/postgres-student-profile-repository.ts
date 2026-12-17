import type { Kysely } from 'kysely';
import type { SchoolId, StudentId, StudentProfile } from '@thp/domain';
import type { StudentProfileRepository } from '@thp/ports';
import { studentProfileMapper } from '../mappers/student-profile-mapper.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresStudentProfileRepository implements StudentProfileRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(schoolId: SchoolId, id: StudentId): Promise<StudentProfile | null> {
    const row = await this.db
      .selectFrom('student_profiles')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : studentProfileMapper.fromRow(row);
  }

  async findByIds(
    schoolId: SchoolId,
    ids: readonly StudentId[],
  ): Promise<readonly StudentProfile[]> {
    if (ids.length === 0) return [];
    const rows = await this.db
      .selectFrom('student_profiles')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', 'in', ids)
      .execute();
    return rows.map(studentProfileMapper.fromRow);
  }

  save(profile: StudentProfile): Promise<void> {
    return upsert(this.db, 'student_profiles', studentProfileMapper.toRow(profile));
  }
}
