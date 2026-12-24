import type { SchoolId, SchoolStandards } from '@thp/domain';
import type { SchoolStandardsRepository } from '@thp/ports';

export class InMemorySchoolStandardsRepository implements SchoolStandardsRepository {
  private readonly lists = new Map<SchoolId, SchoolStandards>();

  save(list: SchoolStandards): Promise<void> {
    this.lists.set(list.schoolId, list);
    return Promise.resolve();
  }

  find(schoolId: SchoolId): Promise<SchoolStandards | null> {
    return Promise.resolve(this.lists.get(schoolId) ?? null);
  }

  remove(schoolId: SchoolId): Promise<void> {
    this.lists.delete(schoolId);
    return Promise.resolve();
  }
}
