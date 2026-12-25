import type { ClassId, ClassMapRecord, MapBasis, SchoolId, TaughtStandard } from '@thp/domain';

/** Each class's curriculum map: what it follows, and the standards marked as taught. */
export interface ClassMapRepository {
  /** The class's map, its taught standards in code order; null until it has been chosen. */
  find(schoolId: SchoolId, classId: ClassId): Promise<ClassMapRecord | null>;
  listBySchool(schoolId: SchoolId): Promise<readonly ClassMapRecord[]>;
  /** Sets what the class's map follows. The standards marked as taught are kept. */
  setBasis(schoolId: SchoolId, classId: ClassId, basis: MapBasis): Promise<void>;
  /** Marks a standard as taught, or changes its day. */
  markTaught(schoolId: SchoolId, classId: ClassId, taught: TaughtStandard): Promise<void>;
  unmarkTaught(schoolId: SchoolId, classId: ClassId, code: string): Promise<void>;
}
