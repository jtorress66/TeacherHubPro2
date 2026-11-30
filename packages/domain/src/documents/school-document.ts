import { maxAttachmentBytes } from '../assignments/attachment.ts';
import {
  mayPostAnnouncement,
  type AnnouncementAudience,
  type Poster,
} from '../school-news/announcement.ts';
import type { ClassId, Id, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, requiredText, type ValidationError } from '../shared/validation.ts';

export type SchoolDocumentId = Id<'SchoolDocument'>;
export type ReturnedFormId = Id<'ReturnedForm'>;

export const maxDocumentBytes = maxAttachmentBytes;
export const maxDocumentTitleLength = 150;
export const maxReviewNoteLength = 300;

const pdf = 'application/pdf';
const docx = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const png = 'image/png';
const jpeg = 'image/jpeg';

/** Each type a file may be, told by its first bytes (never by its name or the browser's word). */
const signatures: readonly { readonly type: string; readonly bytes: readonly number[] }[] = [
  { type: pdf, bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { type: png, bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { type: jpeg, bytes: [0xff, 0xd8, 0xff] },
  { type: docx, bytes: [0x50, 0x4b, 0x03, 0x04] },
];

/** What the school may post: PDF, Word or an image. */
const documentTypes: readonly string[] = [pdf, docx, png, jpeg];
/** What a family may send back: a PDF, or a photo of the signed page. */
const returnTypes: readonly string[] = [pdf, png, jpeg];

const typeOf = (bytes: Uint8Array): string | null =>
  signatures.find((s) => s.bytes.every((byte, i) => bytes[i] === byte))?.type ?? null;

/** The file's type when it is allowed, or why it is refused. */
function checkFile(bytes: Uint8Array, allowed: readonly string[]): Result<string, ValidationError> {
  if (bytes.length === 0) return invalid('file', 'required');
  if (bytes.length > maxDocumentBytes) return invalid('file', 'too_large');
  const type = typeOf(bytes);
  return type !== null && allowed.includes(type) ? ok(type) : invalid('file', 'not_allowed');
}

/** A file the school posts for families: the whole school's (no class) or one class's. */
export interface SchoolDocument {
  readonly id: SchoolDocumentId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId | null;
  readonly authorId: UserId;
  readonly title: string;
  readonly fileName: string;
  readonly contentType: string;
  readonly size: number;
  /** Where its bytes are kept; the second part is the school, so the file goes with the school. */
  readonly key: string;
  /** Families are asked to send it back (signed, filled in). */
  readonly mustReturn: boolean;
  readonly postedAt: Date;
}

export function createSchoolDocument(input: {
  readonly id: SchoolDocumentId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId | null;
  readonly authorId: UserId;
  readonly title: string;
  readonly fileName: string;
  readonly bytes: Uint8Array;
  readonly mustReturn: boolean;
  readonly postedAt: Date;
}): Result<SchoolDocument, ValidationError> {
  const title = requiredText('title', input.title, maxDocumentTitleLength);
  if (!title.ok) return title;
  const type = checkFile(input.bytes, documentTypes);
  if (!type.ok) return type;
  const fileName = requiredText('file', input.fileName);
  if (!fileName.ok) return fileName;
  return ok({
    id: input.id,
    schoolId: input.schoolId,
    classId: input.classId,
    authorId: input.authorId,
    title: title.value,
    fileName: fileName.value,
    contentType: type.value,
    size: input.bytes.length,
    key: `documents/${input.schoolId}/${input.id}`,
    mustReturn: input.mustReturn,
    postedAt: input.postedAt,
  });
}

/** Whoever runs the school posts anywhere; a teacher only to a class they teach. */
export const mayPostDocument = (poster: Poster, audience: AnnouncementAudience): boolean =>
  mayPostAnnouncement(poster, audience);

/** The author or whoever runs the school may delete a document. */
export const mayRemoveDocument = (poster: Poster, document: SchoolDocument): boolean =>
  poster.managesSchool || document.authorId === poster.id;

/**
 * Families' returns can hold private papers (enrollment, medical forms), so only whoever runs
 * the school sees returns of a school document; a class document's teacher sees its returns.
 */
export const maySeeReturns = (
  poster: Poster,
  document: SchoolDocument,
  classTeacherId: UserId | null,
): boolean => poster.managesSchool || (document.classId !== null && classTeacherId === poster.id);

export const returnStatuses = ['received', 'approved', 'changes_requested'] as const;
export type ReturnStatus = (typeof returnStatuses)[number];

/** A file a family sent back for a document, for one student on the roster. */
export interface ReturnedForm {
  readonly id: ReturnedFormId;
  readonly schoolId: SchoolId;
  readonly documentId: SchoolDocumentId;
  readonly studentId: StudentId;
  readonly fileName: string;
  readonly contentType: string;
  readonly size: number;
  readonly key: string;
  readonly status: ReturnStatus;
  /** What the family should change; shown to them. */
  readonly note: string | null;
  readonly uploadedAt: Date;
  readonly reviewedAt: Date | null;
  readonly reviewedBy: UserId | null;
}

export function createReturnedForm(input: {
  readonly id: ReturnedFormId;
  readonly schoolId: SchoolId;
  readonly documentId: SchoolDocumentId;
  readonly studentId: StudentId;
  readonly fileName: string;
  readonly bytes: Uint8Array;
  readonly uploadedAt: Date;
}): Result<ReturnedForm, ValidationError> {
  const type = checkFile(input.bytes, returnTypes);
  if (!type.ok) return type;
  const fileName = requiredText('file', input.fileName);
  if (!fileName.ok) return fileName;
  return ok({
    id: input.id,
    schoolId: input.schoolId,
    documentId: input.documentId,
    studentId: input.studentId,
    fileName: fileName.value,
    contentType: type.value,
    size: input.bytes.length,
    key: `returns/${input.schoolId}/${input.id}`,
    status: 'received',
    note: null,
    uploadedAt: input.uploadedAt,
    reviewedAt: null,
    reviewedBy: null,
  });
}

/** Approves a return, or sends it back with a note saying what to change. */
export function reviewReturnedForm(
  form: ReturnedForm,
  decision: Exclude<ReturnStatus, 'received'>,
  note: string,
  by: UserId,
  at: Date,
): Result<ReturnedForm, ValidationError> {
  const text =
    decision === 'changes_requested'
      ? requiredText('note', note, maxReviewNoteLength)
      : optionalText('note', note, maxReviewNoteLength);
  if (!text.ok) return text;
  return ok({ ...form, status: decision, note: text.value, reviewedAt: at, reviewedBy: by });
}

/** The newest of a student's uploads for one document; what its status shows. */
export const latestReturn = (forms: readonly ReturnedForm[]): ReturnedForm | null =>
  [...forms].sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime())[0] ?? null;
