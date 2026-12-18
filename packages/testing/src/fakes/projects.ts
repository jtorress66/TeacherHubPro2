import {
  err,
  ok,
  type AssignmentId,
  type ClassId,
  type Project,
  type ProjectContent,
  type Result,
  type SchoolId,
} from '@thp/domain';
import type { DraftError, ProjectRepository, ProjectRequest, ProjectWriter } from '@thp/ports';
import { someProjectContent } from '../fixtures.ts';
import { InMemoryScopedRepository } from './repositories.ts';

export class InMemoryProjectRepository
  extends InMemoryScopedRepository<Project>
  implements ProjectRepository
{
  async listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly Project[]> {
    const rows = await this.listWhere(schoolId, (row) => row.classId === classId);
    return [...rows].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async findByAssignment(schoolId: SchoolId, assignmentId: AssignmentId): Promise<Project | null> {
    const rows = await this.listWhere(schoolId, (row) => row.assignmentId === assignmentId);
    return rows[0] ?? null;
  }
}

/** Drafts the same project, one step a day, for any request (or fails), recording each request. */
export class FakeProjectWriter implements ProjectWriter {
  readonly requests: ProjectRequest[] = [];

  constructor(private readonly failure: DraftError['code'] | null = null) {}

  write(request: ProjectRequest): Promise<Result<ProjectContent, DraftError>> {
    this.requests.push(request);
    if (this.failure !== null) return Promise.resolve(err({ code: this.failure }));
    return Promise.resolve(
      ok(
        someProjectContent({
          days: Array.from({ length: request.days }, (_, day) => [`Day ${String(day + 1)} step`]),
        }),
      ),
    );
  }
}
