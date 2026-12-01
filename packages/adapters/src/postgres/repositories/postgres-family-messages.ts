import type { Kysely } from 'kysely';
import {
  messageSides,
  type ClassId,
  type FamilyMessage,
  type FamilyMessageId,
  type MessageSide,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { FamilyMessageRepository } from '@thp/ports';
import { oneOf } from '../mappers/columns.ts';
import type { Database, FamilyMessagesTable } from '../schema.ts';
import { upsert } from '../upsert.ts';

const toMessage = (row: FamilyMessagesTable): FamilyMessage => ({
  id: row.id as FamilyMessageId,
  schoolId: row.school_id as SchoolId,
  studentId: row.student_id as StudentId,
  classId: row.class_id as ClassId,
  from: oneOf(messageSides, row.sender, 'family_messages.sender'),
  authorId: row.author_id as UserId | null,
  body: row.body,
  sentAt: row.sent_at,
  readAt: row.read_at,
});

export class PostgresFamilyMessageRepository implements FamilyMessageRepository {
  constructor(private readonly db: Kysely<Database>) {}

  save(message: FamilyMessage): Promise<void> {
    return upsert(this.db, 'family_messages', {
      id: message.id,
      school_id: message.schoolId,
      student_id: message.studentId,
      class_id: message.classId,
      sender: message.from,
      author_id: message.authorId,
      body: message.body,
      sent_at: message.sentAt,
      read_at: message.readAt,
    });
  }

  async listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly FamilyMessage[]> {
    const rows = await this.db
      .selectFrom('family_messages')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('student_id', '=', studentId)
      .orderBy('sent_at')
      .orderBy('id')
      .execute();
    return rows.map(toMessage);
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly FamilyMessage[]> {
    const rows = await this.db
      .selectFrom('family_messages')
      .selectAll()
      .where('school_id', '=', schoolId)
      .orderBy('sent_at')
      .orderBy('id')
      .execute();
    return rows.map(toMessage);
  }

  async markRead(
    schoolId: SchoolId,
    studentId: StudentId,
    from: MessageSide,
    at: Date,
  ): Promise<void> {
    await this.db
      .updateTable('family_messages')
      .set({ read_at: at })
      .where('school_id', '=', schoolId)
      .where('student_id', '=', studentId)
      .where('sender', '=', from)
      .where('read_at', 'is', null)
      .execute();
  }

  async removeByStudent(schoolId: SchoolId, studentId: StudentId): Promise<void> {
    await this.db
      .deleteFrom('family_messages')
      .where('school_id', '=', schoolId)
      .where('student_id', '=', studentId)
      .execute();
  }
}
