import type { Poster } from '../school-news/announcement.ts';
import type { ClassId, Id, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import { requiredText, type ValidationError } from '../shared/validation.ts';

export type FamilyMessageId = Id<'FamilyMessage'>;

export const maxFamilyMessageLength = 2000;

/** Which side wrote a message: the family (through their portal link) or the school's staff. */
export const messageSides = ['family', 'staff'] as const;
export type MessageSide = (typeof messageSides)[number];

/**
 * One message in the conversation between a student's family and the student's teacher. Text
 * only, shown as written. `readAt` is when the other side first read it.
 */
export interface FamilyMessage {
  readonly id: FamilyMessageId;
  readonly schoolId: SchoolId;
  readonly studentId: StudentId;
  /** The student's class when it was sent: its teacher answers. */
  readonly classId: ClassId;
  readonly from: MessageSide;
  /** The staff member who wrote it; null for the family. */
  readonly authorId: UserId | null;
  readonly body: string;
  readonly sentAt: Date;
  readonly readAt: Date | null;
}

export function createFamilyMessage(input: {
  readonly id: FamilyMessageId;
  readonly schoolId: SchoolId;
  readonly studentId: StudentId;
  readonly classId: ClassId;
  readonly from: MessageSide;
  readonly authorId: UserId | null;
  readonly body: string;
  readonly sentAt: Date;
}): Result<FamilyMessage, ValidationError> {
  const body = requiredText('body', input.body, maxFamilyMessageLength);
  if (!body.ok) return body;
  return ok({ ...input, body: body.value, readAt: null });
}

/**
 * The class's teacher reads a family's conversation, and so does whoever runs the school (for
 * the school's oversight; families and teachers are told so).
 */
export const mayReadConversation = (reader: Poster, classTeacherId: UserId | null): boolean =>
  reader.managesSchool || classTeacherId === reader.id;

/** Only the class's teacher answers the family; whoever runs the school only reads. */
export const mayReplyToFamily = (writer: Poster, classTeacherId: UserId | null): boolean =>
  classTeacherId === writer.id;

/** How many of the other side's messages this side has not read yet. */
export const unreadCount = (messages: readonly FamilyMessage[], reader: MessageSide): number =>
  messages.filter((m) => m.from !== reader && m.readAt === null).length;
