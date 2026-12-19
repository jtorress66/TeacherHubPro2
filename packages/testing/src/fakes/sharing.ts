import {
  bySharedOrder,
  isVisibleTo,
  matchesFilter,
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
import { InMemoryScopedRepository } from './repositories.ts';

const newestFirst = bySharedOrder('newest');

export class InMemorySharedResourceRepository
  extends InMemoryScopedRepository<SharedResource>
  implements SharedResourceRepository
{
  async findBySource(schoolId: SchoolId, sourceId: string): Promise<SharedResource | null> {
    return (await this.listWhere(schoolId)).find((r) => r.sourceId === sourceId) ?? null;
  }

  async listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly SharedResource[]> {
    return [...(await this.listWhere(schoolId, (r) => r.teacherId === teacherId))].sort(
      newestFirst,
    );
  }

  findVisible(schoolId: SchoolId, id: SharedResourceId): Promise<SharedResource | null> {
    const found = this.all().find((r) => r.id === id);
    return Promise.resolve(found !== undefined && isVisibleTo(found, schoolId) ? found : null);
  }

  browse(
    schoolId: SchoolId,
    filter: SharedFilter,
    order: SharedOrder,
    limit: number,
  ): Promise<readonly SharedResource[]> {
    return Promise.resolve(
      this.all()
        .filter((r) => isVisibleTo(r, schoolId) && matchesFilter(r, filter))
        .sort(bySharedOrder(order))
        .slice(0, limit),
    );
  }

  async countCopy(id: SharedResourceId): Promise<void> {
    const found = this.all().find((r) => r.id === id);
    if (found !== undefined) await this.save({ ...found, copies: found.copies + 1 });
  }

  findAny(id: SharedResourceId): Promise<SharedResource | null> {
    return Promise.resolve(this.all().find((r) => r.id === id) ?? null);
  }

  listAll(status: SharedStatus | null, limit: number): Promise<readonly SharedResource[]> {
    return Promise.resolve(
      this.all()
        .filter((r) => status === null || r.status === status)
        .sort(newestFirst)
        .slice(0, limit),
    );
  }
}

export class InMemoryResourceReportRepository implements ResourceReportRepository {
  private reports: ResourceReport[] = [];

  save(report: ResourceReport): Promise<void> {
    this.reports = [...this.reports.filter((r) => r.id !== report.id), report];
    return Promise.resolve();
  }

  hasReported(resourceId: SharedResourceId, reporterId: UserId): Promise<boolean> {
    return Promise.resolve(
      this.reports.some((r) => r.resourceId === resourceId && r.reporterId === reporterId),
    );
  }

  listAll(limit: number): Promise<readonly ResourceReport[]> {
    return Promise.resolve(
      [...this.reports]
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit),
    );
  }

  deleteForResource(resourceId: SharedResourceId): Promise<void> {
    this.reports = this.reports.filter((r) => r.resourceId !== resourceId);
    return Promise.resolve();
  }
}
