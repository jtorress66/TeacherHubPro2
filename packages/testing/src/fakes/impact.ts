import { byImpactOrder, type ImpactReport, type SchoolId } from '@thp/domain';
import type { ImpactReportRepository } from '@thp/ports';
import { InMemoryScopedRepository } from './repositories.ts';

export class InMemoryImpactReportRepository
  extends InMemoryScopedRepository<ImpactReport>
  implements ImpactReportRepository
{
  async listBySchool(schoolId: SchoolId): Promise<readonly ImpactReport[]> {
    return [...(await this.listWhere(schoolId))].sort(byImpactOrder);
  }

  findByShareHash(tokenHash: string): Promise<ImpactReport | null> {
    return this.findWhere((report) => report.share?.tokenHash === tokenHash);
  }

  listAll(limit: number): Promise<readonly ImpactReport[]> {
    return Promise.resolve([...this.all()].sort(byImpactOrder).slice(0, limit));
  }
}
