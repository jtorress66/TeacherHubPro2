import { byPilotOrder, type Pilot, type SchoolId } from '@thp/domain';
import type { PilotRepository } from '@thp/ports';
import { InMemoryScopedRepository } from './repositories.ts';

export class InMemoryPilotRepository
  extends InMemoryScopedRepository<Pilot>
  implements PilotRepository
{
  async listBySchool(schoolId: SchoolId): Promise<readonly Pilot[]> {
    return [...(await this.listWhere(schoolId))].sort(byPilotOrder);
  }

  listAll(limit: number): Promise<readonly Pilot[]> {
    return Promise.resolve([...this.all()].sort(byPilotOrder).slice(0, limit));
  }
}
