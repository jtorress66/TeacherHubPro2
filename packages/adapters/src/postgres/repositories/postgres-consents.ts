import type { Kysely } from 'kysely';
import {
  consentDecisions,
  consentKinds,
  type ClassId,
  type ConsentAnswer,
  type ConsentAnswerId,
  type ConsentRequest,
  type ConsentRequestId,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { ConsentAnswerRepository, ConsentRequestRepository } from '@thp/ports';
import { localDate, oneOf } from '../mappers/columns.ts';
import type { ConsentAnswersTable, ConsentRequestsTable, Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

const toRequest = (row: ConsentRequestsTable): ConsentRequest => ({
  id: row.id as ConsentRequestId,
  schoolId: row.school_id as SchoolId,
  classId: row.class_id as ClassId | null,
  authorId: row.author_id as UserId,
  kind: oneOf(consentKinds, row.kind, 'consent_requests.kind'),
  title: row.title,
  details: row.details,
  dueDate: row.due_date === null ? null : localDate(row.due_date, 'consent_requests.due_date'),
  postedAt: row.posted_at,
});

const requestRow = (r: ConsentRequest): ConsentRequestsTable => ({
  id: r.id,
  school_id: r.schoolId,
  class_id: r.classId,
  author_id: r.authorId,
  kind: r.kind,
  title: r.title,
  details: r.details,
  due_date: r.dueDate,
  posted_at: r.postedAt,
});

export class PostgresConsentRequestRepository implements ConsentRequestRepository {
  constructor(private readonly db: Kysely<Database>) {}

  save(request: ConsentRequest): Promise<void> {
    return upsert(this.db, 'consent_requests', requestRow(request));
  }

  async find(schoolId: SchoolId, id: ConsentRequestId): Promise<ConsentRequest | null> {
    const row = await this.db
      .selectFrom('consent_requests')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : toRequest(row);
  }

  /** The answers go with it (the database cascades). */
  async remove(schoolId: SchoolId, id: ConsentRequestId): Promise<void> {
    await this.db
      .deleteFrom('consent_requests')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly ConsentRequest[]> {
    const rows = await this.db
      .selectFrom('consent_requests')
      .selectAll()
      .where('school_id', '=', schoolId)
      .orderBy('posted_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(toRequest);
  }
}

const toAnswer = (row: ConsentAnswersTable): ConsentAnswer => ({
  id: row.id as ConsentAnswerId,
  schoolId: row.school_id as SchoolId,
  requestId: row.request_id as ConsentRequestId,
  studentId: row.student_id as StudentId,
  decision: oneOf(consentDecisions, row.decision, 'consent_answers.decision'),
  signedName: row.signed_name,
  answeredAt: row.answered_at,
});

const answerRow = (a: ConsentAnswer): ConsentAnswersTable => ({
  id: a.id,
  school_id: a.schoolId,
  request_id: a.requestId,
  student_id: a.studentId,
  decision: a.decision,
  signed_name: a.signedName,
  answered_at: a.answeredAt,
});

export class PostgresConsentAnswerRepository implements ConsentAnswerRepository {
  constructor(private readonly db: Kysely<Database>) {}

  save(answer: ConsentAnswer): Promise<void> {
    return upsert(this.db, 'consent_answers', answerRow(answer));
  }

  listByRequest(
    schoolId: SchoolId,
    requestId: ConsentRequestId,
  ): Promise<readonly ConsentAnswer[]> {
    return this.list(schoolId, 'request_id', requestId);
  }

  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly ConsentAnswer[]> {
    return this.list(schoolId, 'student_id', studentId);
  }

  listBySchool(schoolId: SchoolId): Promise<readonly ConsentAnswer[]> {
    return this.list(schoolId, null, null);
  }

  async removeByStudent(schoolId: SchoolId, studentId: StudentId): Promise<void> {
    await this.db
      .deleteFrom('consent_answers')
      .where('school_id', '=', schoolId)
      .where('student_id', '=', studentId)
      .execute();
  }

  private async list(
    schoolId: SchoolId,
    column: 'request_id' | 'student_id' | null,
    value: string | null,
  ): Promise<readonly ConsentAnswer[]> {
    let query = this.db.selectFrom('consent_answers').selectAll().where('school_id', '=', schoolId);
    if (column !== null && value !== null) query = query.where(column, '=', value);
    const rows = await query.orderBy('answered_at').orderBy('id').execute();
    return rows.map(toAnswer);
  }
}
