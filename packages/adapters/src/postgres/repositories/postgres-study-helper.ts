import type { Kysely, Selectable } from 'kysely';
import {
  helperReplyKinds,
  languages,
  type ClassId,
  type HelperReplyKind,
  type SchoolId,
  type StudentId,
  type StudyHelperSettings,
  type StudyHelperTurn,
  type StudyHelperTurnId,
} from '@thp/domain';
import type { StudyHelperSettingsRepository, StudyHelperTurnRepository } from '@thp/ports';
import { oneOf, readJson, toJson } from '../mappers/columns.ts';
import type { Database, StudyHelperSettingsTable, StudyHelperTurnsTable } from '../schema.ts';

const statuses = ['pending', 'answered', 'failed'] as const;

function studentIds(value: unknown): StudentId[] {
  if (!Array.isArray(value) || !value.every((id) => typeof id === 'string')) {
    throw new Error('Unexpected value in study_helper_settings.off_students');
  }
  return value as StudentId[];
}

const settingsFromRow = (row: Selectable<StudyHelperSettingsTable>): StudyHelperSettings => ({
  schoolId: row.school_id as SchoolId,
  classId: row.class_id as ClassId,
  enabled: row.enabled,
  dailyLimit: row.daily_limit,
  offStudents: studentIds(readJson(row.off_students)),
  timeZone: row.time_zone,
  updatedAt: row.updated_at,
});

const turnFromRow = (row: Selectable<StudyHelperTurnsTable>): StudyHelperTurn => ({
  id: row.id as StudyHelperTurnId,
  schoolId: row.school_id as SchoolId,
  classId: row.class_id as ClassId,
  studentId: row.student_id as StudentId,
  standard: row.standard,
  message: row.message,
  language: oneOf(languages, row.language, 'study_helper_turns.language'),
  status: oneOf(statuses, row.status, 'study_helper_turns.status'),
  kind: row.kind === null ? null : oneOf(helperReplyKinds, row.kind, 'study_helper_turns.kind'),
  reply: row.reply,
  createdAt: row.created_at,
});

export class PostgresStudyHelperSettings implements StudyHelperSettingsRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async find(schoolId: SchoolId, classId: ClassId): Promise<StudyHelperSettings | null> {
    const row = await this.db
      .selectFrom('study_helper_settings')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('class_id', '=', classId)
      .executeTakeFirst();
    return row === undefined ? null : settingsFromRow(row);
  }

  async save(settings: StudyHelperSettings): Promise<void> {
    const row = {
      class_id: settings.classId,
      school_id: settings.schoolId,
      enabled: settings.enabled,
      daily_limit: settings.dailyLimit,
      off_students: toJson(settings.offStudents),
      time_zone: settings.timeZone,
      updated_at: settings.updatedAt,
    };
    await this.db
      .insertInto('study_helper_settings')
      .values(row)
      .onConflict((conflict) => conflict.column('class_id').doUpdateSet(row))
      .execute();
  }
}

export class PostgresStudyHelperTurns implements StudyHelperTurnRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async enqueue(turn: StudyHelperTurn): Promise<void> {
    await this.db
      .insertInto('study_helper_turns')
      .values({
        id: turn.id,
        school_id: turn.schoolId,
        class_id: turn.classId,
        student_id: turn.studentId,
        standard: turn.standard,
        message: turn.message,
        language: turn.language,
        status: turn.status,
        kind: turn.kind,
        reply: turn.reply,
        created_at: turn.createdAt,
      })
      .execute();
  }

  async claimNext(): Promise<StudyHelperTurn | null> {
    const next = this.db
      .selectFrom('study_helper_turns')
      .select('id')
      .where('status', '=', 'pending')
      .where('claimed', '=', false)
      .orderBy('created_at')
      .orderBy('id')
      .limit(1)
      .forUpdate()
      .skipLocked();
    const row = await this.db
      .updateTable('study_helper_turns')
      .set({ claimed: true })
      .where('id', '=', next)
      .returningAll()
      .executeTakeFirst();
    return row === undefined ? null : turnFromRow(row);
  }

  async answer(id: StudyHelperTurnId, kind: HelperReplyKind, reply: string | null): Promise<void> {
    await this.db
      .updateTable('study_helper_turns')
      .set({ status: 'answered', kind, reply })
      .where('id', '=', id)
      .execute();
  }

  async fail(id: StudyHelperTurnId): Promise<void> {
    await this.db
      .updateTable('study_helper_turns')
      .set({ status: 'failed' })
      .where('id', '=', id)
      .execute();
  }

  async listForStudent(
    schoolId: SchoolId,
    studentId: StudentId,
    since: Date,
  ): Promise<readonly StudyHelperTurn[]> {
    const rows = await this.db
      .selectFrom('study_helper_turns')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('student_id', '=', studentId)
      .where('created_at', '>=', since)
      .orderBy('created_at')
      .orderBy('id')
      .execute();
    return rows.map(turnFromRow);
  }

  async listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly StudyHelperTurn[]> {
    const rows = await this.db
      .selectFrom('study_helper_turns')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('class_id', '=', classId)
      .orderBy('created_at')
      .orderBy('id')
      .execute();
    return rows.map(turnFromRow);
  }

  async deleteBefore(cutoff: Date): Promise<number> {
    const result = await this.db
      .deleteFrom('study_helper_turns')
      .where('created_at', '<', cutoff)
      .executeTakeFirst();
    return Number(result.numDeletedRows);
  }
}
