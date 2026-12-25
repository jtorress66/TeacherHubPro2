import { mapBasisKey, type MapBasis, type SchoolId, type StandardsSchedule } from '@thp/domain';
import type { StandardsScheduleRepository } from '@thp/ports';

export class InMemoryStandardsScheduleRepository implements StandardsScheduleRepository {
  private readonly schedules = new Map<string, StandardsSchedule>();

  private static key = (schoolId: SchoolId, basis: MapBasis) => `${schoolId}|${mapBasisKey(basis)}`;

  find(schoolId: SchoolId, basis: MapBasis): Promise<StandardsSchedule | null> {
    const key = InMemoryStandardsScheduleRepository.key(schoolId, basis);
    return Promise.resolve(this.schedules.get(key) ?? null);
  }

  listBySchool(schoolId: SchoolId): Promise<readonly StandardsSchedule[]> {
    const own = [...this.schedules]
      .filter(([, schedule]) => schedule.schoolId === schoolId)
      .sort(([a], [b]) => (a < b ? -1 : 1));
    return Promise.resolve(own.map(([, schedule]) => schedule));
  }

  save(schedule: StandardsSchedule): Promise<void> {
    const key = InMemoryStandardsScheduleRepository.key(schedule.schoolId, schedule.basis);
    this.schedules.set(key, schedule);
    return Promise.resolve();
  }

  remove(schoolId: SchoolId, basis: MapBasis): Promise<void> {
    this.schedules.delete(InMemoryStandardsScheduleRepository.key(schoolId, basis));
    return Promise.resolve();
  }
}
