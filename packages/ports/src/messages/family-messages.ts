import type { FamilyMessage, MessageSide, SchoolId, StudentId } from '@thp/domain';

/** The conversations between families and teachers, one per student. */
export interface FamilyMessageRepository {
  save(message: FamilyMessage): Promise<void>;
  /** A student's conversation, oldest first. */
  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly FamilyMessage[]>;
  /** Every message of the school, oldest first. */
  listBySchool(schoolId: SchoolId): Promise<readonly FamilyMessage[]>;
  /** Marks as read, at `at`, the student's unread messages written by `from`. */
  markRead(schoolId: SchoolId, studentId: StudentId, from: MessageSide, at: Date): Promise<void>;
  /** Deletes a student's conversation (the student is being deleted). */
  removeByStudent(schoolId: SchoolId, studentId: StudentId): Promise<void>;
}
