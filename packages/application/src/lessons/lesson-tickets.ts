import type {
  LessonParticipant,
  LessonParticipantId,
  LessonSession,
  LessonSessionId,
  SchoolId,
  UserId,
} from '@thp/domain';
import type { TicketSigner } from '@thp/ports';
import { liveTicketLifetimeMs } from '../live/live-tickets.ts';

/**
 * Who is acting in a live lesson, known only from a verified ticket. Lesson tickets carry their
 * own roles, so a game's ticket never opens a lesson and the other way round.
 */
export type LessonActor =
  | {
      readonly role: 'lesson_host';
      readonly schoolId: SchoolId;
      readonly sessionId: LessonSessionId;
      readonly userId: UserId;
    }
  | {
      readonly role: 'lesson_student';
      readonly schoolId: SchoolId;
      readonly sessionId: LessonSessionId;
      readonly participantId: LessonParticipantId;
    };

const expiry = (now: Date) => new Date(now.getTime() + liveTicketLifetimeMs);

export const lessonHostTicket = (
  signer: TicketSigner,
  session: LessonSession,
  userId: UserId,
  now: Date,
): string =>
  signer.sign(
    { role: 'lesson_host', schoolId: session.schoolId, sessionId: session.id, userId },
    expiry(now),
  );

export const lessonStudentTicket = (
  signer: TicketSigner,
  participant: LessonParticipant,
  now: Date,
): string =>
  signer.sign(
    {
      role: 'lesson_student',
      schoolId: participant.schoolId,
      sessionId: participant.sessionId,
      participantId: participant.id,
    },
    expiry(now),
  );

/** The actor behind a genuine lesson ticket, or null. */
export function readLessonTicket(
  signer: TicketSigner,
  ticket: string,
  now: Date,
): LessonActor | null {
  const payload = signer.verify(ticket, now);
  if (payload === null) return null;
  const { role, schoolId, sessionId, userId, participantId } = payload;
  if (schoolId === undefined || sessionId === undefined) return null;
  const scope = { schoolId: schoolId as SchoolId, sessionId: sessionId as LessonSessionId };
  if (role === 'lesson_host' && userId !== undefined) {
    return { role, ...scope, userId: userId as UserId };
  }
  if (role === 'lesson_student' && participantId !== undefined) {
    return { role, ...scope, participantId: participantId as LessonParticipantId };
  }
  return null;
}
