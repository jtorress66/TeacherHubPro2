import type { FamilyMessage, MessageSide, SchoolId, StudentId } from '@thp/domain';
import type { FamilyMessageRepository } from '@thp/ports';

export class InMemoryFamilyMessageRepository implements FamilyMessageRepository {
  private messages: FamilyMessage[] = [];

  save(message: FamilyMessage): Promise<void> {
    this.messages = [...this.messages.filter((m) => m.id !== message.id), message];
    return Promise.resolve();
  }

  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly FamilyMessage[]> {
    return Promise.resolve(this.where((m) => m.schoolId === schoolId && m.studentId === studentId));
  }

  listBySchool(schoolId: SchoolId): Promise<readonly FamilyMessage[]> {
    return Promise.resolve(this.where((m) => m.schoolId === schoolId));
  }

  markRead(schoolId: SchoolId, studentId: StudentId, from: MessageSide, at: Date): Promise<void> {
    this.messages = this.messages.map((m) =>
      m.schoolId === schoolId && m.studentId === studentId && m.from === from && m.readAt === null
        ? { ...m, readAt: at }
        : m,
    );
    return Promise.resolve();
  }

  removeByStudent(schoolId: SchoolId, studentId: StudentId): Promise<void> {
    this.messages = this.messages.filter(
      (m) => m.schoolId !== schoolId || m.studentId !== studentId,
    );
    return Promise.resolve();
  }

  private where(keep: (message: FamilyMessage) => boolean): FamilyMessage[] {
    return this.messages
      .filter(keep)
      .sort((a, b) => a.sentAt.getTime() - b.sentAt.getTime() || a.id.localeCompare(b.id));
  }
}
