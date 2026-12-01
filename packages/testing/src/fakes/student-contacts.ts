import type { SchoolId, StudentContacts, StudentId } from '@thp/domain';
import type { StudentContactsRepository } from '@thp/ports';

export class InMemoryStudentContactsRepository implements StudentContactsRepository {
  private readonly contacts = new Map<string, StudentContacts>();

  private static key(schoolId: SchoolId, studentId: StudentId): string {
    return `${schoolId}/${studentId}`;
  }

  find(schoolId: SchoolId, studentId: StudentId): Promise<StudentContacts | null> {
    return Promise.resolve(
      this.contacts.get(InMemoryStudentContactsRepository.key(schoolId, studentId)) ?? null,
    );
  }

  findMany(
    schoolId: SchoolId,
    studentIds: readonly StudentId[],
  ): Promise<readonly StudentContacts[]> {
    const ids = new Set(studentIds);
    return Promise.resolve(
      [...this.contacts.values()].filter((c) => c.schoolId === schoolId && ids.has(c.studentId)),
    );
  }

  save(contacts: StudentContacts): Promise<void> {
    this.contacts.set(
      InMemoryStudentContactsRepository.key(contacts.schoolId, contacts.studentId),
      contacts,
    );
    return Promise.resolve();
  }

  remove(schoolId: SchoolId, studentId: StudentId): Promise<void> {
    this.contacts.delete(InMemoryStudentContactsRepository.key(schoolId, studentId));
    return Promise.resolve();
  }
}
