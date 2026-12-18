import type { Kysely } from 'kysely';
import type { AssignmentId, ClassId, Project, ProjectId, SchoolId } from '@thp/domain';
import type { ProjectRepository } from '@thp/ports';
import { projectMapper } from '../mappers/project-mapper.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresProjectRepository implements ProjectRepository {
  constructor(private readonly db: Kysely<Database>) {}

  private select(schoolId: SchoolId) {
    return this.db.selectFrom('projects').selectAll().where('school_id', '=', schoolId);
  }

  async findById(schoolId: SchoolId, id: ProjectId): Promise<Project | null> {
    const row = await this.select(schoolId).where('id', '=', id).executeTakeFirst();
    return row === undefined ? null : projectMapper.fromRow(row);
  }

  save(project: Project): Promise<void> {
    return upsert(this.db, 'projects', projectMapper.toRow(project));
  }

  async delete(schoolId: SchoolId, id: ProjectId): Promise<void> {
    await this.db
      .deleteFrom('projects')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly Project[]> {
    const rows = await this.select(schoolId)
      .where('class_id', '=', classId)
      .orderBy('created_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(projectMapper.fromRow);
  }

  async findByAssignment(schoolId: SchoolId, assignmentId: AssignmentId): Promise<Project | null> {
    const row = await this.select(schoolId)
      .where('assignment_id', '=', assignmentId)
      .executeTakeFirst();
    return row === undefined ? null : projectMapper.fromRow(row);
  }
}
