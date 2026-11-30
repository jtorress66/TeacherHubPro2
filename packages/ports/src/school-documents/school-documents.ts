import type {
  ReturnedForm,
  ReturnedFormId,
  SchoolDocument,
  SchoolDocumentId,
  SchoolId,
  StudentId,
} from '@thp/domain';

/** The files a school posts for families. Their bytes are in the file store. */
export interface SchoolDocumentRepository {
  /** Adds the document or replaces the one with the same ID. */
  save(document: SchoolDocument): Promise<void>;
  find(schoolId: SchoolId, id: SchoolDocumentId): Promise<SchoolDocument | null>;
  remove(schoolId: SchoolId, id: SchoolDocumentId): Promise<void>;
  /** Newest first. */
  listBySchool(schoolId: SchoolId): Promise<readonly SchoolDocument[]>;
}

/** The files families send back. Their bytes are in the file store. */
export interface ReturnedFormRepository {
  /** Adds the return or replaces the one with the same ID (after a review). */
  save(form: ReturnedForm): Promise<void>;
  find(schoolId: SchoolId, id: ReturnedFormId): Promise<ReturnedForm | null>;
  remove(schoolId: SchoolId, id: ReturnedFormId): Promise<void>;
  /** Oldest first. */
  listByDocument(
    schoolId: SchoolId,
    documentId: SchoolDocumentId,
  ): Promise<readonly ReturnedForm[]>;
  /** Oldest first. */
  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly ReturnedForm[]>;
  /** Oldest first. */
  listBySchool(schoolId: SchoolId): Promise<readonly ReturnedForm[]>;
}
