import { describe, expect, it } from 'vitest';
import {
  createReturnedForm,
  createSchoolDocument,
  reviewReturnedForm,
  type ClassId,
  type ReturnedFormId,
  type SchoolDocumentId,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { ReturnedFormRepository, SchoolDocumentRepository } from '@thp/ports';

/**
 * Uses the shared fixtures: teacher-1, class-1, and student-1 and student-one in school-a;
 * school-b is another school.
 */
const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;
const pdf = new TextEncoder().encode('%PDF-1.7');
const day = (n: number) => new Date(Date.UTC(2026, 10, n, 12));

function document(id: string, n: number, classId: string | null = null) {
  const made = createSchoolDocument({
    id: id as SchoolDocumentId,
    schoolId: schoolA,
    classId: classId as ClassId | null,
    authorId: 'teacher-1' as UserId,
    title: `Form ${id}`,
    fileName: `${id}.pdf`,
    bytes: pdf,
    mustReturn: true,
    postedAt: day(n),
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
}

function returned(id: string, documentId: string, studentId: string, n: number) {
  const made = createReturnedForm({
    id: id as ReturnedFormId,
    schoolId: schoolA,
    documentId: documentId as SchoolDocumentId,
    studentId: studentId as StudentId,
    fileName: `${id}.pdf`,
    bytes: pdf,
    uploadedAt: day(n),
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
}

export function schoolDocumentRepositoryContract(
  name: string,
  make: () => SchoolDocumentRepository,
): void {
  describe(`${name} (SchoolDocumentRepository contract)`, () => {
    it('keeps documents, newest first, in their own school only', async () => {
      const repo = make();
      const older = document('doc-old', 1);
      const newer = document('doc-new', 5, 'class-1');
      await repo.save(older);
      await repo.save(newer);

      expect(await repo.listBySchool(schoolA)).toEqual([newer, older]);
      expect(await repo.find(schoolA, newer.id)).toEqual(newer);
      expect(await repo.find(schoolB, newer.id)).toBeNull();
      expect(await repo.listBySchool(schoolB)).toEqual([]);
    });

    it('removes a document only in its own school', async () => {
      const repo = make();
      const doc = document('doc-1', 1);
      await repo.save(doc);
      await repo.remove(schoolB, doc.id);
      expect(await repo.find(schoolA, doc.id)).toEqual(doc);
      await repo.remove(schoolA, doc.id);
      expect(await repo.find(schoolA, doc.id)).toBeNull();
    });
  });
}

/** Needs the document `doc-1` saved first, as the database requires. */
export function returnedFormRepositoryContract(
  name: string,
  make: () => Promise<ReturnedFormRepository>,
): void {
  describe(`${name} (ReturnedFormRepository contract)`, () => {
    it('lists returns by document, by student and by school, oldest first', async () => {
      const repo = await make();
      const second = returned('ret-2', 'doc-1', 'student-1', 3);
      const first = returned('ret-1', 'doc-1', 'student-1', 2);
      const other = returned('ret-3', 'doc-1', 'student-one', 4);
      for (const form of [second, other, first]) await repo.save(form);

      expect(await repo.listByDocument(schoolA, 'doc-1' as SchoolDocumentId)).toEqual([
        first,
        second,
        other,
      ]);
      expect(await repo.listByStudent(schoolA, 'student-1' as StudentId)).toEqual([first, second]);
      expect(await repo.listBySchool(schoolA)).toEqual([first, second, other]);
      expect(await repo.listBySchool(schoolB)).toEqual([]);
      expect(await repo.find(schoolB, first.id)).toBeNull();
    });

    it('keeps a review, and removes a return only in its own school', async () => {
      const repo = await make();
      const form = returned('ret-1', 'doc-1', 'student-1', 2);
      await repo.save(form);
      const reviewed = reviewReturnedForm(
        form,
        'changes_requested',
        'Sign it',
        'teacher-1' as UserId,
        day(6),
      );
      if (!reviewed.ok) throw new Error('bad review');
      await repo.save(reviewed.value);
      expect(await repo.find(schoolA, form.id)).toEqual(reviewed.value);

      await repo.remove(schoolB, form.id);
      expect(await repo.find(schoolA, form.id)).not.toBeNull();
      await repo.remove(schoolA, form.id);
      expect(await repo.find(schoolA, form.id)).toBeNull();
    });
  });
}

/** The document the returns contract points at. */
export const returnedFormsParentDocument = () => document('doc-1', 1);
