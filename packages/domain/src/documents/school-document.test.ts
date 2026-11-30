import { describe, expect, it } from 'vitest';
import type { ClassId, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import { valueOf } from '../test-support.ts';
import {
  createReturnedForm,
  createSchoolDocument,
  latestReturn,
  maxDocumentBytes,
  mayPostDocument,
  mayRemoveDocument,
  maySeeReturns,
  reviewReturnedForm,
  type ReturnedForm,
  type ReturnedFormId,
  type SchoolDocumentId,
} from './school-document.ts';

const schoolId = 'school-1' as SchoolId;
const admin = { id: 'admin-1' as UserId, managesSchool: true };
const teacher = { id: 'teacher-1' as UserId, managesSchool: false };
const classA = 'class-a' as ClassId;
const at = new Date('2026-11-30T15:00:00Z');

const bytes = {
  pdf: new TextEncoder().encode('%PDF-1.7 form'),
  png: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]),
  jpg: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1]),
  docx: new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1]),
  exe: new Uint8Array([0x4d, 0x5a, 0x90, 0x00]),
};

const document = (overrides: Partial<Parameters<typeof createSchoolDocument>[0]> = {}) =>
  valueOf(
    createSchoolDocument({
      id: 'doc-1' as SchoolDocumentId,
      schoolId,
      classId: null,
      authorId: admin.id,
      title: '  Enrollment packet ',
      fileName: ' enrollment.pdf ',
      bytes: bytes.pdf,
      mustReturn: true,
      postedAt: at,
      ...overrides,
    }),
  );

const returned = (overrides: Partial<Parameters<typeof createReturnedForm>[0]> = {}) =>
  valueOf(
    createReturnedForm({
      id: 'ret-1' as ReturnedFormId,
      schoolId,
      documentId: 'doc-1' as SchoolDocumentId,
      studentId: 'student-1' as StudentId,
      fileName: 'signed.jpg',
      bytes: bytes.jpg,
      uploadedAt: at,
      ...overrides,
    }),
  );

describe('createSchoolDocument', () => {
  it('keeps a trimmed title and file name, its real type and size, under the school’s key', () => {
    expect(document()).toEqual({
      id: 'doc-1',
      schoolId,
      classId: null,
      authorId: 'admin-1',
      title: 'Enrollment packet',
      fileName: 'enrollment.pdf',
      contentType: 'application/pdf',
      size: bytes.pdf.length,
      key: 'documents/school-1/doc-1',
      mustReturn: true,
      postedAt: at,
    });
  });

  it('takes PDF, Word and images by their content, and refuses anything else', () => {
    expect(document({ fileName: 'handbook.docx', bytes: bytes.docx }).contentType).toBe(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    expect(document({ fileName: 'map.png', bytes: bytes.png }).contentType).toBe('image/png');
    expect(
      createSchoolDocument({
        id: 'doc-1' as SchoolDocumentId,
        schoolId,
        classId: null,
        authorId: admin.id,
        title: 'Virus',
        fileName: 'form.pdf',
        bytes: bytes.exe,
        mustReturn: false,
        postedAt: at,
      }),
    ).toEqual({ ok: false, error: { field: 'file', code: 'not_allowed' } });
  });

  it('refuses a missing title, an empty file or one that is too large', () => {
    const base = {
      id: 'doc-1' as SchoolDocumentId,
      schoolId,
      classId: null,
      authorId: admin.id,
      title: 'Form',
      fileName: 'form.pdf',
      bytes: bytes.pdf,
      mustReturn: false,
      postedAt: at,
    };
    expect(createSchoolDocument({ ...base, title: ' ' })).toEqual({
      ok: false,
      error: { field: 'title', code: 'required' },
    });
    expect(createSchoolDocument({ ...base, bytes: new Uint8Array() })).toEqual({
      ok: false,
      error: { field: 'file', code: 'required' },
    });
    const huge = new Uint8Array(maxDocumentBytes + 1);
    huge.set(bytes.pdf);
    expect(createSchoolDocument({ ...base, bytes: huge })).toEqual({
      ok: false,
      error: { field: 'file', code: 'too_large' },
    });
  });
});

describe('who may post, delete and see returns', () => {
  it('lets whoever runs the school post anywhere, and a teacher only to a class they teach', () => {
    expect(mayPostDocument(admin, { kind: 'school' })).toBe(true);
    expect(mayPostDocument(teacher, { kind: 'class', teacherId: teacher.id })).toBe(true);
    expect(mayPostDocument(teacher, { kind: 'class', teacherId: 'other' as UserId })).toBe(false);
    expect(mayPostDocument(teacher, { kind: 'school' })).toBe(false);
  });

  it('lets the author or whoever runs the school delete a document', () => {
    const slip = document({ classId: classA, authorId: teacher.id });
    expect(mayRemoveDocument(teacher, slip)).toBe(true);
    expect(mayRemoveDocument(admin, slip)).toBe(true);
    expect(mayRemoveDocument(teacher, document())).toBe(false);
  });

  it('shows returns of school documents only to whoever runs the school', () => {
    const enrollment = document();
    const slip = document({ classId: classA, authorId: teacher.id });
    expect(maySeeReturns(admin, enrollment, null)).toBe(true);
    expect(maySeeReturns(teacher, enrollment, null)).toBe(false);
    expect(maySeeReturns(teacher, slip, teacher.id)).toBe(true);
    expect(maySeeReturns({ id: 'other' as UserId, managesSchool: false }, slip, teacher.id)).toBe(
      false,
    );
  });
});

describe('returned forms', () => {
  it('takes a PDF or a photo from a family, waiting to be reviewed', () => {
    expect(returned()).toEqual({
      id: 'ret-1',
      schoolId,
      documentId: 'doc-1',
      studentId: 'student-1',
      fileName: 'signed.jpg',
      contentType: 'image/jpeg',
      size: bytes.jpg.length,
      key: 'returns/school-1/ret-1',
      status: 'received',
      note: null,
      uploadedAt: at,
      reviewedAt: null,
      reviewedBy: null,
    });
    expect(returned({ fileName: 'form.pdf', bytes: bytes.pdf }).contentType).toBe(
      'application/pdf',
    );
  });

  it('refuses a Word file or anything else from a family', () => {
    expect(
      createReturnedForm({
        id: 'ret-1' as ReturnedFormId,
        schoolId,
        documentId: 'doc-1' as SchoolDocumentId,
        studentId: 'student-1' as StudentId,
        fileName: 'form.docx',
        bytes: bytes.docx,
        uploadedAt: at,
      }),
    ).toEqual({ ok: false, error: { field: 'file', code: 'not_allowed' } });
  });

  it('is approved, or sent back with a note saying what to change', () => {
    const later = new Date('2026-12-01T10:00:00Z');
    expect(reviewReturnedForm(returned(), 'approved', '', admin.id, later)).toEqual({
      ok: true,
      value: {
        ...returned(),
        status: 'approved',
        note: null,
        reviewedAt: later,
        reviewedBy: 'admin-1',
      },
    });
    expect(
      reviewReturnedForm(returned(), 'changes_requested', ' Please sign page 2 ', admin.id, later),
    ).toMatchObject({
      ok: true,
      value: { status: 'changes_requested', note: 'Please sign page 2' },
    });
    expect(reviewReturnedForm(returned(), 'changes_requested', ' ', admin.id, later)).toEqual({
      ok: false,
      error: { field: 'note', code: 'required' },
    });
  });

  it('counts a student’s newest upload for a document', () => {
    const first: ReturnedForm = returned();
    const second = returned({
      id: 'ret-2' as ReturnedFormId,
      uploadedAt: new Date('2026-12-02T10:00:00Z'),
    });
    expect(latestReturn([second, first])).toEqual(second);
    expect(latestReturn([])).toBeNull();
  });
});
