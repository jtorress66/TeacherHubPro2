import type { Kysely } from 'kysely';
import type {
  ClassId,
  LessonParticipant,
  LessonParticipantId,
  LessonResponse,
  LessonSession,
  LessonSessionId,
  PresentationId,
  SchoolId,
} from '@thp/domain';
import type {
  LessonParticipantRepository,
  LessonResponseRepository,
  LessonSessionRepository,
} from '@thp/ports';
import {
  lessonParticipantMapper,
  lessonResponseMapper,
  lessonSessionMapper,
} from '../mappers/lesson-mappers.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresLessonSessionRepository implements LessonSessionRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(schoolId: SchoolId, id: LessonSessionId): Promise<LessonSession | null> {
    const row = await this.db
      .selectFrom('lesson_sessions')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : lessonSessionMapper.fromRow(row);
  }

  save(session: LessonSession): Promise<void> {
    return upsert(this.db, 'lesson_sessions', lessonSessionMapper.toRow(session));
  }

  async delete(schoolId: SchoolId, id: LessonSessionId): Promise<void> {
    await this.db
      .deleteFrom('lesson_sessions')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async findOpenByPin(pin: string): Promise<LessonSession | null> {
    const row = await this.db
      .selectFrom('lesson_sessions')
      .selectAll()
      .where('pin', '=', pin)
      .where('status', '<>', 'ended')
      .executeTakeFirst();
    return row === undefined ? null : lessonSessionMapper.fromRow(row);
  }

  async listOpenByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly LessonSession[]> {
    const rows = await this.db
      .selectFrom('lesson_sessions')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('class_id', '=', classId)
      .where('status', '<>', 'ended')
      .orderBy('created_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(lessonSessionMapper.fromRow);
  }

  async listByPresentation(
    schoolId: SchoolId,
    presentationId: PresentationId,
  ): Promise<readonly LessonSession[]> {
    const rows = await this.db
      .selectFrom('lesson_sessions')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('presentation_id', '=', presentationId)
      .orderBy('created_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(lessonSessionMapper.fromRow);
  }
}

export class PostgresLessonParticipantRepository implements LessonParticipantRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(schoolId: SchoolId, id: LessonParticipantId): Promise<LessonParticipant | null> {
    const row = await this.db
      .selectFrom('lesson_participants')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : lessonParticipantMapper.fromRow(row);
  }

  save(participant: LessonParticipant): Promise<void> {
    return upsert(this.db, 'lesson_participants', lessonParticipantMapper.toRow(participant));
  }

  async listBySession(
    schoolId: SchoolId,
    sessionId: LessonSessionId,
  ): Promise<readonly LessonParticipant[]> {
    const rows = await this.db
      .selectFrom('lesson_participants')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('session_id', '=', sessionId)
      .orderBy('joined_at')
      .orderBy('id')
      .execute();
    return rows.map(lessonParticipantMapper.fromRow);
  }

  async deleteBySession(schoolId: SchoolId, sessionId: LessonSessionId): Promise<void> {
    await this.db
      .deleteFrom('lesson_participants')
      .where('school_id', '=', schoolId)
      .where('session_id', '=', sessionId)
      .execute();
  }
}

export class PostgresLessonResponseRepository implements LessonResponseRepository {
  constructor(private readonly db: Kysely<Database>) {}

  /** Answering the same slide again replaces the earlier answer. */
  async save(response: LessonResponse): Promise<void> {
    const row = lessonResponseMapper.toRow(response);
    await this.db
      .insertInto('lesson_responses')
      .values(row)
      .onConflict((conflict) =>
        conflict.columns(['session_id', 'participant_id', 'slide']).doUpdateSet({
          answer: row.answer,
          hidden: row.hidden,
          answered_at: row.answered_at,
        }),
      )
      .execute();
  }

  async listBySession(
    schoolId: SchoolId,
    sessionId: LessonSessionId,
  ): Promise<readonly LessonResponse[]> {
    const rows = await this.db
      .selectFrom('lesson_responses')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('session_id', '=', sessionId)
      .orderBy('slide')
      .orderBy('answered_at')
      .orderBy('participant_id')
      .execute();
    return rows.map(lessonResponseMapper.fromRow);
  }

  async deleteBySession(schoolId: SchoolId, sessionId: LessonSessionId): Promise<void> {
    await this.db
      .deleteFrom('lesson_responses')
      .where('school_id', '=', schoolId)
      .where('session_id', '=', sessionId)
      .execute();
  }
}
