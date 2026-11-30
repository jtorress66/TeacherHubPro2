import type {
  ReturnedForm,
  ReturnedFormId,
  SchoolDocument,
  SchoolDocumentId,
  SchoolId,
  StudentId,
} from '@thp/domain';
import type { ReturnedFormRepository, SchoolDocumentRepository } from '@thp/ports';

export class InMemorySchoolDocumentRepository implements SchoolDocumentRepository {
  private readonly documents = new Map<string, SchoolDocument>();

  save(document: SchoolDocument): Promise<void> {
    this.documents.set(document.id, document);
    return Promise.resolve();
  }

  find(schoolId: SchoolId, id: SchoolDocumentId): Promise<SchoolDocument | null> {
    const found = this.documents.get(id);
    return Promise.resolve(found?.schoolId === schoolId ? found : null);
  }

  remove(schoolId: SchoolId, id: SchoolDocumentId): Promise<void> {
    if (this.documents.get(id)?.schoolId === schoolId) this.documents.delete(id);
    return Promise.resolve();
  }

  listBySchool(schoolId: SchoolId): Promise<readonly SchoolDocument[]> {
    return Promise.resolve(
      [...this.documents.values()]
        .filter((d) => d.schoolId === schoolId)
        .sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime() || a.id.localeCompare(b.id)),
    );
  }
}

export class InMemoryReturnedFormRepository implements ReturnedFormRepository {
  private readonly forms = new Map<string, ReturnedForm>();

  save(form: ReturnedForm): Promise<void> {
    this.forms.set(form.id, form);
    return Promise.resolve();
  }

  find(schoolId: SchoolId, id: ReturnedFormId): Promise<ReturnedForm | null> {
    const found = this.forms.get(id);
    return Promise.resolve(found?.schoolId === schoolId ? found : null);
  }

  remove(schoolId: SchoolId, id: ReturnedFormId): Promise<void> {
    if (this.forms.get(id)?.schoolId === schoolId) this.forms.delete(id);
    return Promise.resolve();
  }

  listByDocument(
    schoolId: SchoolId,
    documentId: SchoolDocumentId,
  ): Promise<readonly ReturnedForm[]> {
    return Promise.resolve(this.where(schoolId, (f) => f.documentId === documentId));
  }

  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly ReturnedForm[]> {
    return Promise.resolve(this.where(schoolId, (f) => f.studentId === studentId));
  }

  listBySchool(schoolId: SchoolId): Promise<readonly ReturnedForm[]> {
    return Promise.resolve(this.where(schoolId, () => true));
  }

  private where(schoolId: SchoolId, keep: (form: ReturnedForm) => boolean): ReturnedForm[] {
    return [...this.forms.values()]
      .filter((f) => f.schoolId === schoolId && keep(f))
      .sort((a, b) => a.uploadedAt.getTime() - b.uploadedAt.getTime() || a.id.localeCompare(b.id));
  }
}
