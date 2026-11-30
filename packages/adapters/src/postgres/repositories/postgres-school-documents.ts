import type { Kysely } from 'kysely';
import {
  returnStatuses,
  type ClassId,
  type ReturnedForm,
  type ReturnedFormId,
  type SchoolDocument,
  type SchoolDocumentId,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { ReturnedFormRepository, SchoolDocumentRepository } from '@thp/ports';
import { oneOf } from '../mappers/columns.ts';
import type { Database, ReturnedFormsTable, SchoolDocumentsTable } from '../schema.ts';
import { upsert } from '../upsert.ts';

const toDocument = (row: SchoolDocumentsTable): SchoolDocument => ({
  id: row.id as SchoolDocumentId,
  schoolId: row.school_id as SchoolId,
  classId: row.class_id as ClassId | null,
  authorId: row.author_id as UserId,
  title: row.title,
  fileName: row.file_name,
  contentType: row.content_type,
  size: row.size,
  key: row.key,
  mustReturn: row.must_return,
  postedAt: row.posted_at,
});

const documentRow = (d: SchoolDocument): SchoolDocumentsTable => ({
  id: d.id,
  school_id: d.schoolId,
  class_id: d.classId,
  author_id: d.authorId,
  title: d.title,
  file_name: d.fileName,
  content_type: d.contentType,
  size: d.size,
  key: d.key,
  must_return: d.mustReturn,
  posted_at: d.postedAt,
});

export class PostgresSchoolDocumentRepository implements SchoolDocumentRepository {
  constructor(private readonly db: Kysely<Database>) {}

  save(document: SchoolDocument): Promise<void> {
    return upsert(this.db, 'school_documents', documentRow(document));
  }

  async find(schoolId: SchoolId, id: SchoolDocumentId): Promise<SchoolDocument | null> {
    const row = await this.db
      .selectFrom('school_documents')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : toDocument(row);
  }

  async remove(schoolId: SchoolId, id: SchoolDocumentId): Promise<void> {
    await this.db
      .deleteFrom('school_documents')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly SchoolDocument[]> {
    const rows = await this.db
      .selectFrom('school_documents')
      .selectAll()
      .where('school_id', '=', schoolId)
      .orderBy('posted_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(toDocument);
  }
}

const toForm = (row: ReturnedFormsTable): ReturnedForm => ({
  id: row.id as ReturnedFormId,
  schoolId: row.school_id as SchoolId,
  documentId: row.document_id as SchoolDocumentId,
  studentId: row.student_id as StudentId,
  fileName: row.file_name,
  contentType: row.content_type,
  size: row.size,
  key: row.key,
  status: oneOf(returnStatuses, row.status, 'returned_forms.status'),
  note: row.note,
  uploadedAt: row.uploaded_at,
  reviewedAt: row.reviewed_at,
  reviewedBy: row.reviewed_by as UserId | null,
});

const formRow = (f: ReturnedForm): ReturnedFormsTable => ({
  id: f.id,
  school_id: f.schoolId,
  document_id: f.documentId,
  student_id: f.studentId,
  file_name: f.fileName,
  content_type: f.contentType,
  size: f.size,
  key: f.key,
  status: f.status,
  note: f.note,
  uploaded_at: f.uploadedAt,
  reviewed_at: f.reviewedAt,
  reviewed_by: f.reviewedBy,
});

export class PostgresReturnedFormRepository implements ReturnedFormRepository {
  constructor(private readonly db: Kysely<Database>) {}

  save(form: ReturnedForm): Promise<void> {
    return upsert(this.db, 'returned_forms', formRow(form));
  }

  async find(schoolId: SchoolId, id: ReturnedFormId): Promise<ReturnedForm | null> {
    const row = await this.db
      .selectFrom('returned_forms')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : toForm(row);
  }

  async remove(schoolId: SchoolId, id: ReturnedFormId): Promise<void> {
    await this.db
      .deleteFrom('returned_forms')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  listByDocument(
    schoolId: SchoolId,
    documentId: SchoolDocumentId,
  ): Promise<readonly ReturnedForm[]> {
    return this.list(schoolId, 'document_id', documentId);
  }

  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly ReturnedForm[]> {
    return this.list(schoolId, 'student_id', studentId);
  }

  listBySchool(schoolId: SchoolId): Promise<readonly ReturnedForm[]> {
    return this.list(schoolId, null, null);
  }

  private async list(
    schoolId: SchoolId,
    column: 'document_id' | 'student_id' | null,
    value: string | null,
  ): Promise<readonly ReturnedForm[]> {
    let query = this.db.selectFrom('returned_forms').selectAll().where('school_id', '=', schoolId);
    if (column !== null && value !== null) query = query.where(column, '=', value);
    const rows = await query.orderBy('uploaded_at').orderBy('id').execute();
    return rows.map(toForm);
  }
}
