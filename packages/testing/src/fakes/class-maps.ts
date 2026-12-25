import type { ClassId, ClassMapRecord, MapBasis, SchoolId, TaughtStandard } from '@thp/domain';
import type { ClassMapRepository } from '@thp/ports';

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export class InMemoryClassMapRepository implements ClassMapRepository {
  private readonly bases = new Map<string, Omit<ClassMapRecord, 'taught'>>();
  private readonly marks = new Map<string, Map<string, TaughtStandard>>();

  private static key = (schoolId: SchoolId, classId: ClassId) => `${schoolId}|${classId}`;

  find(schoolId: SchoolId, classId: ClassId): Promise<ClassMapRecord | null> {
    const key = InMemoryClassMapRepository.key(schoolId, classId);
    const found = this.bases.get(key);
    if (found === undefined) return Promise.resolve(null);
    const taught = [...(this.marks.get(key)?.values() ?? [])].sort((a, b) =>
      byText(a.code, b.code),
    );
    return Promise.resolve({ ...found, taught });
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly ClassMapRecord[]> {
    const own = [...this.bases.values()]
      .filter((map) => map.schoolId === schoolId)
      .sort((a, b) => byText(a.classId, b.classId));
    const maps = await Promise.all(own.map(({ classId }) => this.find(schoolId, classId)));
    return maps.flatMap((map) => map ?? []);
  }

  setBasis(schoolId: SchoolId, classId: ClassId, basis: MapBasis): Promise<void> {
    const key = InMemoryClassMapRepository.key(schoolId, classId);
    this.bases.set(key, { schoolId, classId, basis });
    return Promise.resolve();
  }

  markTaught(schoolId: SchoolId, classId: ClassId, taught: TaughtStandard): Promise<void> {
    const key = InMemoryClassMapRepository.key(schoolId, classId);
    const own = this.marks.get(key) ?? new Map<string, TaughtStandard>();
    this.marks.set(key, own.set(taught.code, taught));
    return Promise.resolve();
  }

  unmarkTaught(schoolId: SchoolId, classId: ClassId, code: string): Promise<void> {
    this.marks.get(InMemoryClassMapRepository.key(schoolId, classId))?.delete(code);
    return Promise.resolve();
  }
}
