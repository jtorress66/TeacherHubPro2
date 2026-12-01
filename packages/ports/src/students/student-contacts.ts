import type { SchoolId, StudentContacts, StudentId } from '@thp/domain';

/** Each student's guardians and emergency contacts, one set per student record. */
export interface StudentContactsRepository {
  find(schoolId: SchoolId, studentId: StudentId): Promise<StudentContacts | null>;
  /** The contacts of these students in the school; students without any are left out. */
  findMany(
    schoolId: SchoolId,
    studentIds: readonly StudentId[],
  ): Promise<readonly StudentContacts[]>;
  /** Adds or replaces the student's contacts. */
  save(contacts: StudentContacts): Promise<void>;
  remove(schoolId: SchoolId, studentId: StudentId): Promise<void>;
}
