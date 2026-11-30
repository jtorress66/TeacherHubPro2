import type { SampleSchool, SchoolId } from '@thp/domain';
import type { SampleSchoolRepository } from '@thp/ports';

export class InMemorySampleSchoolRepository implements SampleSchoolRepository {
  private readonly samples = new Map<SchoolId, SampleSchool>();

  find(schoolId: SchoolId): Promise<SampleSchool | null> {
    return Promise.resolve(this.samples.get(schoolId) ?? null);
  }

  save(sample: SampleSchool): Promise<void> {
    this.samples.set(sample.schoolId, sample);
    return Promise.resolve();
  }

  useAiTries(schoolId: SchoolId, count: number, limit: number): Promise<boolean> {
    const sample = this.samples.get(schoolId);
    if (sample === undefined || sample.aiTriesUsed + count > limit) return Promise.resolve(false);
    this.samples.set(schoolId, { ...sample, aiTriesUsed: sample.aiTriesUsed + count });
    return Promise.resolve(true);
  }

  list(): Promise<readonly SampleSchool[]> {
    return Promise.resolve(
      [...this.samples.values()].sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime()),
    );
  }

  listOver(now: Date): Promise<readonly SchoolId[]> {
    return Promise.resolve(
      [...this.samples.values()]
        .filter((sample) => sample.endsAt.getTime() <= now.getTime())
        .map((sample) => sample.schoolId),
    );
  }

  /** Stands in for the database dropping the row with its school. */
  remove(schoolId: SchoolId): void {
    this.samples.delete(schoolId);
  }
}
