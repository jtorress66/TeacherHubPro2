import type {
  ConsentAnswer,
  ConsentRequest,
  ConsentRequestId,
  SchoolId,
  StudentId,
} from '@thp/domain';

/** The yes-or-no questions a school asks families. */
export interface ConsentRequestRepository {
  /** Adds the request or replaces the one with the same ID. */
  save(request: ConsentRequest): Promise<void>;
  find(schoolId: SchoolId, id: ConsentRequestId): Promise<ConsentRequest | null>;
  /** Removes the request and every answer to it. */
  remove(schoolId: SchoolId, id: ConsentRequestId): Promise<void>;
  /** Newest first. */
  listBySchool(schoolId: SchoolId): Promise<readonly ConsentRequest[]>;
}

/** Families' answers. Each answer is kept, so the record shows when a family changed its mind. */
export interface ConsentAnswerRepository {
  save(answer: ConsentAnswer): Promise<void>;
  /** Oldest first. */
  listByRequest(schoolId: SchoolId, requestId: ConsentRequestId): Promise<readonly ConsentAnswer[]>;
  /** Oldest first. */
  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly ConsentAnswer[]>;
  /** Oldest first. */
  listBySchool(schoolId: SchoolId): Promise<readonly ConsentAnswer[]>;
  /** Removes a student's answers (the student is being deleted). */
  removeByStudent(schoolId: SchoolId, studentId: StudentId): Promise<void>;
}
