import {
  createReturnedForm,
  createSchoolDocument,
  latestReturn,
  mayPostDocument,
  mayRemoveDocument,
  maySeeReturns,
  ok,
  rateRules,
  reviewReturnedForm,
  type AuditEventId,
  type Class,
  type ClassId,
  type PortalLink,
  type Poster,
  type ReturnedForm,
  type ReturnedFormId,
  type Result,
  type SchoolDocument,
  type SchoolDocumentId,
  type SchoolId,
  type Student,
  type User,
} from '@thp/domain';
import type {
  AuditLog,
  ClassRepository,
  Clock,
  FileStore,
  IdGenerator,
  PortalLinkRepository,
  RateLimiter,
  ReturnedFormRepository,
  SchoolDocumentRepository,
  StoredFile,
  StudentRepository,
  SubscriptionRepository,
  TokenHasher,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { openFamilyLink, type FamilyLinkDeps } from '../portals/family-link.ts';
import { SchoolManagementPolicy } from '../policies/school-management.ts';

interface PolicyDeps {
  readonly subscriptions: SubscriptionRepository;
}

interface DocumentDeps extends PolicyDeps {
  readonly schoolDocuments: SchoolDocumentRepository;
  readonly returnedForms: ReturnedFormRepository;
  readonly classes: ClassRepository;
  readonly files: FileStore;
}

const posterOf = async (deps: PolicyDeps, actor: User): Promise<Poster> => ({
  id: actor.id,
  managesSchool: await new SchoolManagementPolicy(deps).allows(actor, actor.schoolId),
});

/** The teacher of a class document's class; null for a school document. */
async function classTeacherOf(deps: DocumentDeps, document: SchoolDocument) {
  if (document.classId === null) return null;
  return (await deps.classes.findById(document.schoolId, document.classId))?.teacherId ?? null;
}

/** Whether a staff member sees a document: everyone sees the school's, teachers their classes'. */
const visibleTo = (
  poster: Poster,
  document: SchoolDocument,
  ownClasses: ReadonlySet<string>,
): boolean => poster.managesSchool || document.classId === null || ownClasses.has(document.classId);

/** A file ready to send: its bytes and the name it came with. */
export interface DocumentFile {
  readonly fileName: string;
  readonly file: StoredFile;
}

const fileOf = async (
  files: FileStore,
  item: { readonly key: string; readonly fileName: string },
): Promise<Result<DocumentFile, UseCaseError>> => {
  const file = await files.get(item.key);
  return file.ok ? ok({ fileName: item.fileName, file: file.value }) : fail('not_found');
};

/** Posts a file for the whole school or one class, and keeps its bytes in the file store. */
export class PostSchoolDocument {
  constructor(
    private readonly deps: DocumentDeps & { readonly ids: IdGenerator; readonly clock: Clock },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId | null;
    readonly title: string;
    readonly fileName: string;
    readonly bytes: Uint8Array;
    readonly mustReturn: boolean;
  }): Promise<Result<SchoolDocument, UseCaseError>> {
    const { actor } = input;
    const { deps } = this;
    const cls =
      input.classId === null ? null : await deps.classes.findById(actor.schoolId, input.classId);
    if (input.classId !== null && cls === null) return fail('not_found');
    const audience =
      cls === null
        ? ({ kind: 'school' } as const)
        : ({ kind: 'class', teacherId: cls.teacherId } as const);
    if (!mayPostDocument(await posterOf(deps, actor), audience)) return fail('forbidden');
    const made = createSchoolDocument({
      id: deps.ids.next() as SchoolDocumentId,
      schoolId: actor.schoolId,
      classId: cls?.id ?? null,
      authorId: actor.id,
      title: input.title,
      fileName: input.fileName,
      bytes: input.bytes,
      mustReturn: input.mustReturn,
      postedAt: deps.clock.now(),
    });
    if (!made.ok) return made;
    const stored = await deps.files.put(made.value.key, {
      bytes: input.bytes,
      contentType: made.value.contentType,
    });
    if (!stored.ok) return fail('storage_unavailable');
    await deps.schoolDocuments.save(made.value);
    return ok(made.value);
  }
}

/** Deletes a document with every return of it, and all their files. */
export class DeleteSchoolDocument {
  constructor(private readonly deps: DocumentDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly documentId: SchoolDocumentId;
  }): Promise<Result<true, UseCaseError>> {
    const { actor } = input;
    const { deps } = this;
    const document = await deps.schoolDocuments.find(actor.schoolId, input.documentId);
    if (document === null) return fail('not_found');
    if (!mayRemoveDocument(await posterOf(deps, actor), document)) return fail('forbidden');
    for (const form of await deps.returnedForms.listByDocument(actor.schoolId, document.id)) {
      await deps.returnedForms.remove(actor.schoolId, form.id);
      await deps.files.delete(form.key);
    }
    await deps.schoolDocuments.remove(actor.schoolId, document.id);
    await deps.files.delete(document.key);
    return ok(true);
  }
}

export interface DocumentRow {
  readonly document: SchoolDocument;
  /** Null for the whole school. */
  readonly className: string | null;
  readonly canRemove: boolean;
  readonly canSeeReturns: boolean;
}

export interface DocumentList {
  readonly canPostToSchool: boolean;
  /** The classes this person may post to. */
  readonly classes: readonly Class[];
  /** Newest first. */
  readonly documents: readonly DocumentRow[];
}

/** The documents a staff member sees, and what they may do with each. */
export class ListSchoolDocuments {
  constructor(private readonly deps: DocumentDeps) {}

  async execute(input: { readonly actor: User }): Promise<DocumentList> {
    const { actor } = input;
    const { deps } = this;
    const poster = await posterOf(deps, actor);
    const allClasses = await deps.classes.listBySchool(actor.schoolId, { includeArchived: true });
    const byId = new Map(allClasses.map((cls) => [cls.id as string, cls]));
    const own = new Set(
      allClasses.filter((c) => c.teacherId === actor.id).map((c) => c.id as string),
    );
    const documents = (await deps.schoolDocuments.listBySchool(actor.schoolId)).filter((d) =>
      visibleTo(poster, d, own),
    );
    return {
      canPostToSchool: poster.managesSchool,
      classes: (await deps.classes.listBySchool(actor.schoolId)).filter((cls) =>
        mayPostDocument(poster, { kind: 'class', teacherId: cls.teacherId }),
      ),
      documents: documents.map((document) => {
        const cls = document.classId === null ? undefined : byId.get(document.classId);
        return {
          document,
          className: cls?.name ?? null,
          canRemove: mayRemoveDocument(poster, document),
          canSeeReturns: maySeeReturns(poster, document, cls?.teacherId ?? null),
        };
      }),
    };
  }
}

/** A staff member opens a document they can see. */
export class OpenSchoolDocument {
  constructor(private readonly deps: DocumentDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly documentId: SchoolDocumentId;
  }): Promise<Result<DocumentFile, UseCaseError>> {
    const { actor } = input;
    const { deps } = this;
    const document = await deps.schoolDocuments.find(actor.schoolId, input.documentId);
    if (document === null) return fail('not_found');
    const poster = await posterOf(deps, actor);
    const teacherId = await classTeacherOf(deps, document);
    const own = new Set(
      teacherId === actor.id && document.classId !== null ? [document.classId] : [],
    );
    if (!visibleTo(poster, document, own)) return fail('not_found');
    return fileOf(deps.files, document);
  }
}

export interface ReturnRow {
  readonly student: Student;
  readonly className: string;
  /** The newest upload, which its status shows; null when nothing came back yet. */
  readonly latest: ReturnedForm | null;
}

/** The returns checklist: every student the document is for, with their newest return. */
export class GetDocumentReturns {
  constructor(private readonly deps: DocumentDeps & { readonly students: StudentRepository }) {}

  async execute(input: {
    readonly actor: User;
    readonly documentId: SchoolDocumentId;
  }): Promise<
    Result<{ readonly document: SchoolDocument; readonly rows: readonly ReturnRow[] }, UseCaseError>
  > {
    const { actor } = input;
    const { deps } = this;
    const document = await deps.schoolDocuments.find(actor.schoolId, input.documentId);
    if (document === null) return fail('not_found');
    const poster = await posterOf(deps, actor);
    if (!maySeeReturns(poster, document, await classTeacherOf(deps, document))) {
      return fail('forbidden');
    }
    const classes = [
      ...(document.classId === null
        ? await deps.classes.listBySchool(actor.schoolId)
        : [await deps.classes.findById(actor.schoolId, document.classId)].filter(
            (cls): cls is Class => cls !== null,
          )),
    ].sort((a, b) => a.name.localeCompare(b.name));
    const returns = await deps.returnedForms.listByDocument(actor.schoolId, document.id);
    const rows: ReturnRow[] = [];
    for (const cls of classes) {
      const roster = [...(await deps.students.listByClass(actor.schoolId, cls.id))].sort(
        (a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName),
      );
      for (const student of roster) {
        rows.push({
          student,
          className: cls.name,
          latest: latestReturn(returns.filter((form) => form.studentId === student.id)),
        });
      }
    }
    return ok({ document, rows });
  }
}

async function findReviewable(
  deps: DocumentDeps,
  actor: User,
  returnId: ReturnedFormId,
): Promise<Result<ReturnedForm, UseCaseError>> {
  const form = await deps.returnedForms.find(actor.schoolId, returnId);
  if (form === null) return fail('not_found');
  const document = await deps.schoolDocuments.find(actor.schoolId, form.documentId);
  if (document === null) return fail('not_found');
  const poster = await posterOf(deps, actor);
  if (!maySeeReturns(poster, document, await classTeacherOf(deps, document))) {
    return fail('forbidden');
  }
  return ok(form);
}

/** Approves a return, or sends it back with a note the family sees. */
export class ReviewReturnedForm {
  constructor(private readonly deps: DocumentDeps & { readonly clock: Clock }) {}

  async execute(input: {
    readonly actor: User;
    readonly returnId: ReturnedFormId;
    readonly decision: 'approved' | 'changes_requested';
    readonly note: string;
  }): Promise<Result<ReturnedForm, UseCaseError>> {
    const { actor } = input;
    const found = await findReviewable(this.deps, actor, input.returnId);
    if (!found.ok) return found;
    const reviewed = reviewReturnedForm(
      found.value,
      input.decision,
      input.note,
      actor.id,
      this.deps.clock.now(),
    );
    if (!reviewed.ok) return reviewed;
    await this.deps.returnedForms.save(reviewed.value);
    return ok(reviewed.value);
  }
}

/** Opens a family's returned file for review; every opening goes in the activity log. */
export class OpenReturnedForm {
  constructor(
    private readonly deps: DocumentDeps & {
      readonly auditLog: AuditLog;
      readonly ids: IdGenerator;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly returnId: ReturnedFormId;
  }): Promise<Result<DocumentFile, UseCaseError>> {
    const { actor } = input;
    const { deps } = this;
    const found = await findReviewable(deps, actor, input.returnId);
    if (!found.ok) return found;
    const file = await fileOf(deps.files, found.value);
    if (!file.ok) return file;
    await deps.auditLog.record({
      id: deps.ids.next() as AuditEventId,
      schoolId: actor.schoolId,
      actorId: actor.id,
      action: 'returned_form_opened',
      targetId: found.value.id,
      at: deps.clock.now(),
      review: null,
      count: null,
      classId: null,
    });
    return file;
  }
}

/** How many returns wait for this person's review (the newest per student, still "received"). */
export class CountReturnsToReview {
  constructor(private readonly deps: DocumentDeps) {}

  async execute(input: { readonly actor: User }): Promise<number> {
    const { actor } = input;
    const { deps } = this;
    const poster = await posterOf(deps, actor);
    const classes = await deps.classes.listBySchool(actor.schoolId, { includeArchived: true });
    const teacherOf = new Map(classes.map((cls) => [cls.id as string, cls.teacherId]));
    const reviewable = new Set(
      (await deps.schoolDocuments.listBySchool(actor.schoolId))
        .filter((d) =>
          maySeeReturns(poster, d, d.classId === null ? null : (teacherOf.get(d.classId) ?? null)),
        )
        .map((d) => d.id as string),
    );
    const newest = new Map<string, ReturnedForm>();
    for (const form of await deps.returnedForms.listBySchool(actor.schoolId)) {
      if (reviewable.has(form.documentId)) newest.set(`${form.documentId}/${form.studentId}`, form);
    }
    return [...newest.values()].filter((form) => form.status === 'received').length;
  }
}

interface FamilyDeps extends FamilyLinkDeps, DocumentDeps {
  readonly portalLinks: PortalLinkRepository;
  readonly tokenHasher: TokenHasher;
  readonly clock: Clock;
}

async function familyLink(deps: FamilyDeps, token: string): Promise<PortalLink | null> {
  const opened = await openFamilyLink(deps, token);
  return opened.ok ? opened.value : null;
}

/** A document a family can see: the school's, or their child's class's. */
async function familyDocument(
  deps: FamilyDeps,
  link: PortalLink,
  documentId: SchoolDocumentId,
): Promise<SchoolDocument | null> {
  const document = await deps.schoolDocuments.find(link.schoolId, documentId);
  if (document === null) return null;
  return document.classId === null || document.classId === link.classId ? document : null;
}

/** What a family sees: each document for them, newest first, with their newest return of it. */
export interface FamilyDocument {
  readonly document: SchoolDocument;
  readonly latest: ReturnedForm | null;
}

export async function familyDocuments(
  deps: {
    readonly schoolDocuments: SchoolDocumentRepository;
    readonly returnedForms: ReturnedFormRepository;
  },
  schoolId: SchoolId,
  link: { readonly classId: ClassId; readonly studentId: Student['id'] },
): Promise<FamilyDocument[]> {
  const documents = (await deps.schoolDocuments.listBySchool(schoolId)).filter(
    (d) => d.classId === null || d.classId === link.classId,
  );
  const returns = await deps.returnedForms.listByStudent(schoolId, link.studentId);
  return documents.map((document) => ({
    document,
    latest: latestReturn(returns.filter((form) => form.documentId === document.id)),
  }));
}

/** A family downloads a document posted for them. */
export class ReadFamilyDocument {
  constructor(private readonly deps: FamilyDeps) {}

  async execute(input: {
    readonly token: string;
    readonly documentId: SchoolDocumentId;
  }): Promise<Result<DocumentFile, UseCaseError>> {
    const link = await familyLink(this.deps, input.token);
    if (link === null) return fail('not_found');
    const document = await familyDocument(this.deps, link, input.documentId);
    if (document === null) return fail('not_found');
    return fileOf(this.deps.files, document);
  }
}

/**
 * A family sends back a form for their child: a PDF or a photo, for a document asked back from
 * their school or class. One link sends a limited number of files a day.
 */
export class UploadReturnedForm {
  constructor(
    private readonly deps: FamilyDeps & {
      readonly ids: IdGenerator;
      readonly rateLimiter: RateLimiter;
    },
  ) {}

  async execute(input: {
    readonly token: string;
    readonly documentId: SchoolDocumentId;
    readonly fileName: string;
    readonly bytes: Uint8Array;
  }): Promise<Result<ReturnedForm, UseCaseError>> {
    const { deps } = this;
    const link = await familyLink(deps, input.token);
    if (link === null) return fail('not_found');
    const document = await familyDocument(deps, link, input.documentId);
    if (document === null) return fail('not_found');
    if (!document.mustReturn) return fail('forbidden');
    const at = deps.clock.now();
    const allowed = await deps.rateLimiter.hit({
      key: `family-upload:${link.id}`,
      ...rateRules.familyUpload,
      at,
    });
    if (!allowed) return fail('rate_limited');
    const made = createReturnedForm({
      id: deps.ids.next() as ReturnedFormId,
      schoolId: link.schoolId,
      documentId: document.id,
      studentId: link.studentId,
      fileName: input.fileName,
      bytes: input.bytes,
      uploadedAt: at,
    });
    if (!made.ok) return made;
    const stored = await deps.files.put(made.value.key, {
      bytes: input.bytes,
      contentType: made.value.contentType,
    });
    if (!stored.ok) return fail('storage_unavailable');
    await deps.returnedForms.save(made.value);
    return ok(made.value);
  }
}

/** Removes a student's returned forms and their files (the student is being deleted). */
export async function removeStudentReturns(
  deps: { readonly returnedForms: ReturnedFormRepository; readonly files: FileStore },
  student: Student,
): Promise<void> {
  for (const form of await deps.returnedForms.listByStudent(student.schoolId, student.id)) {
    await deps.returnedForms.remove(student.schoolId, form.id);
    await deps.files.delete(form.key);
  }
}
