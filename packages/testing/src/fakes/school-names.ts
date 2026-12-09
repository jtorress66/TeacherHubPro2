import { schoolNameKey, type SchoolId } from '@thp/domain';
import type { SchoolNames } from '@thp/ports';
import type { InMemorySampleSchoolRepository } from './sample-schools.ts';
import type { InMemorySchoolRepository } from './repositories.ts';

/** Looks through the in-memory schools, leaving out sample schools. */
export class InMemorySchoolNames implements SchoolNames {
  constructor(
    private readonly schools: InMemorySchoolRepository,
    private readonly sampleSchools: InMemorySampleSchoolRepository,
  ) {}

  async isTaken(name: string, except: SchoolId): Promise<boolean> {
    const key = schoolNameKey(name);
    for (const school of this.schools.all()) {
      if (school.id === except || schoolNameKey(school.name) !== key) continue;
      if ((await this.sampleSchools.find(school.id)) === null) return true;
    }
    return false;
  }
}
