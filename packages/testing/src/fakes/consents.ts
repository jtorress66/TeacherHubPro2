import type {
  ConsentAnswer,
  ConsentRequest,
  ConsentRequestId,
  SchoolId,
  StudentId,
} from '@thp/domain';
import type { ConsentAnswerRepository, ConsentRequestRepository } from '@thp/ports';

export class InMemoryConsentAnswerRepository implements ConsentAnswerRepository {
  private answers: ConsentAnswer[] = [];

  save(answer: ConsentAnswer): Promise<void> {
    this.answers = [...this.answers.filter((a) => a.id !== answer.id), answer];
    return Promise.resolve();
  }

  listByRequest(
    schoolId: SchoolId,
    requestId: ConsentRequestId,
  ): Promise<readonly ConsentAnswer[]> {
    return this.list(schoolId, (a) => a.requestId === requestId);
  }

  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly ConsentAnswer[]> {
    return this.list(schoolId, (a) => a.studentId === studentId);
  }

  listBySchool(schoolId: SchoolId): Promise<readonly ConsentAnswer[]> {
    return this.list(schoolId, () => true);
  }

  removeByStudent(schoolId: SchoolId, studentId: StudentId): Promise<void> {
    this.answers = this.answers.filter((a) => a.schoolId !== schoolId || a.studentId !== studentId);
    return Promise.resolve();
  }

  /** What the request repository calls when a request is removed (the database cascades). */
  removeByRequest(schoolId: SchoolId, requestId: ConsentRequestId): void {
    this.answers = this.answers.filter((a) => a.schoolId !== schoolId || a.requestId !== requestId);
  }

  private list(
    schoolId: SchoolId,
    keep: (answer: ConsentAnswer) => boolean,
  ): Promise<readonly ConsentAnswer[]> {
    return Promise.resolve(
      this.answers
        .filter((a) => a.schoolId === schoolId && keep(a))
        .sort(
          (a, b) => a.answeredAt.getTime() - b.answeredAt.getTime() || a.id.localeCompare(b.id),
        ),
    );
  }
}

export class InMemoryConsentRequestRepository implements ConsentRequestRepository {
  private readonly requests = new Map<string, ConsentRequest>();

  /** The answers, so removing a request removes them too, as the database does. */
  constructor(private readonly answers?: InMemoryConsentAnswerRepository) {}

  save(request: ConsentRequest): Promise<void> {
    this.requests.set(request.id, request);
    return Promise.resolve();
  }

  find(schoolId: SchoolId, id: ConsentRequestId): Promise<ConsentRequest | null> {
    const found = this.requests.get(id);
    return Promise.resolve(found?.schoolId === schoolId ? found : null);
  }

  remove(schoolId: SchoolId, id: ConsentRequestId): Promise<void> {
    if (this.requests.get(id)?.schoolId === schoolId) {
      this.requests.delete(id);
      this.answers?.removeByRequest(schoolId, id);
    }
    return Promise.resolve();
  }

  listBySchool(schoolId: SchoolId): Promise<readonly ConsentRequest[]> {
    return Promise.resolve(
      [...this.requests.values()]
        .filter((r) => r.schoolId === schoolId)
        .sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime() || a.id.localeCompare(b.id)),
    );
  }
}
