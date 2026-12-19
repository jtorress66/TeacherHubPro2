import {
  authorLabel,
  checkShareDetails,
  hideShared,
  newReport,
  newSharedResource,
  ok,
  personalInfoIn,
  reshare,
  restoreShared,
  reviewShared,
  textsOf,
  type AuditAction,
  type AuditEventId,
  type Class,
  type ClassId,
  type PersonalInfoFinding,
  type ResourceReport,
  type ResourceReportId,
  type Result,
  type SchoolId,
  type ShareDetailsInput,
  type SharedFilter,
  type SharedKind,
  type SharedOrder,
  type SharedResource,
  type SharedResourceId,
  type User,
} from '@thp/domain';
import type {
  AuditLog,
  ResourceReportRepository,
  SchoolRepository,
  SharedResourceRepository,
  StudentRepository,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { sourceFor, type SourceDeps, type SourceWork } from './shared-sources.ts';

/** The most shares the library shows at once, and the super admin's lists. */
export const maxLibraryShown = 60;
export const maxAdminListed = 200;

export type SharingDeps = SourceDeps & {
  readonly sharedResources: SharedResourceRepository;
  readonly resourceReports: ResourceReportRepository;
  readonly students: StudentRepository;
  readonly schools: SchoolRepository;
  readonly auditLog: AuditLog;
};

async function record(
  deps: SharingDeps,
  event: { actor: User; schoolId: SchoolId; action: AuditAction; targetId: string },
): Promise<void> {
  await deps.auditLog.record({
    id: deps.ids.next() as AuditEventId,
    schoolId: event.schoolId,
    actorId: event.actor.id,
    action: event.action,
    targetId: event.targetId,
    at: deps.clock.now(),
    review: null,
    count: null,
    classId: null,
  });
}

/** Every roster name in the teacher's school, for the student information check. */
async function schoolRoster(deps: SharingDeps, schoolId: SchoolId) {
  const classes = await deps.classes.listBySchool(schoolId, { includeArchived: true });
  const rosters = await Promise.all(classes.map((c) => deps.students.listByClass(schoolId, c.id)));
  return rosters.flat();
}

async function findingsIn(
  deps: SharingDeps,
  actor: User,
  texts: readonly string[],
): Promise<PersonalInfoFinding[]> {
  return personalInfoIn(texts, await schoolRoster(deps, actor.schoolId));
}

async function ownWork(
  deps: SharingDeps,
  actor: User,
  kind: SharedKind,
  sourceId: string,
): Promise<Result<SourceWork<SharedKind>, UseCaseError>> {
  const work = await sourceFor(kind).load(deps, actor, sourceId);
  return work === null ? fail('not_found') : ok(work);
}

/** What the share form shows: its starting values, the last share, and what the check found. */
export interface ShareForm {
  readonly kind: SharedKind;
  readonly sourceId: string;
  readonly title: string;
  readonly summary: string | null;
  readonly subject: string | null;
  readonly grade: string | null;
  readonly language: string;
  readonly audience: string;
  readonly existing: SharedResource | null;
  readonly hasPictures: boolean;
  /** A project's class, where it is edited. */
  readonly classId: ClassId | null;
  readonly findings: readonly PersonalInfoFinding[];
}

/** The share form for one of the teacher's plans, games, rubrics or projects. */
export class PrepareShare {
  constructor(private readonly deps: SharingDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly kind: SharedKind;
    readonly sourceId: string;
  }): Promise<Result<ShareForm, UseCaseError>> {
    const { actor, kind, sourceId } = input;
    const work = await ownWork(this.deps, actor, kind, sourceId);
    if (!work.ok) return work;
    const existing = await this.deps.sharedResources.findBySource(actor.schoolId, sourceId);
    const findings = await findingsIn(this.deps, actor, [
      work.value.title,
      ...textsOf(work.value.content),
    ]);
    return ok({
      kind,
      sourceId,
      title: existing?.title ?? work.value.title,
      summary: existing?.summary ?? null,
      subject: existing?.subject ?? work.value.subject,
      grade: existing?.grade ?? work.value.grade,
      language: existing?.language ?? work.value.language ?? actor.language,
      audience: existing?.audience ?? 'school',
      existing,
      hasPictures: work.value.hasPictures,
      classId: work.value.classId,
      findings,
    });
  }
}

export type ShareOutcome =
  | { readonly status: 'shared'; readonly resource: SharedResource }
  | { readonly status: 'blocked'; readonly findings: readonly PersonalInfoFinding[] };

/**
 * Shares the teacher's own work as it is now, or shares it again. Nothing is shared while it
 * holds a roster name, an email address or a phone number.
 */
export class ShareResource {
  constructor(private readonly deps: SharingDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly kind: SharedKind;
    readonly sourceId: string;
    readonly details: ShareDetailsInput;
  }): Promise<Result<ShareOutcome, UseCaseError>> {
    const { actor, kind, sourceId } = input;
    const work = await ownWork(this.deps, actor, kind, sourceId);
    if (!work.ok) return work;
    const details = checkShareDetails(input.details);
    if (!details.ok) return details;
    const findings = await findingsIn(this.deps, actor, [
      details.value.title,
      details.value.summary ?? '',
      ...textsOf(work.value.content),
    ]);
    if (findings.length > 0) return ok({ status: 'blocked', findings });
    const now = this.deps.clock.now();
    const existing = await this.deps.sharedResources.findBySource(actor.schoolId, sourceId);
    const content = work.value.content;
    let resource: SharedResource;
    if (existing === null) {
      resource = newSharedResource(
        {
          id: this.deps.ids.next() as SharedResourceId,
          schoolId: actor.schoolId,
          teacherId: actor.id,
          authorName: actor.name,
          sourceId,
        },
        details.value,
        content,
        now,
      );
    } else {
      const again = reshare(
        existing,
        { details: details.value, content, authorName: actor.name },
        now,
      );
      if (!again.ok) return again;
      resource = again.value;
    }
    await this.deps.sharedResources.save(resource);
    await record(this.deps, {
      actor,
      schoolId: actor.schoolId,
      action: 'resource_shared',
      targetId: resource.id,
    });
    return ok({ status: 'shared', resource });
  }
}

/** The teacher stops sharing their own share; copies already made stay with their makers. */
export class StopSharing {
  constructor(private readonly deps: SharingDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly id: SharedResourceId;
  }): Promise<Result<true, UseCaseError>> {
    const { actor, id } = input;
    const resource = await this.deps.sharedResources.findById(actor.schoolId, id);
    if (resource?.teacherId !== actor.id) return fail('not_found');
    await this.deps.resourceReports.deleteForResource(id);
    await this.deps.sharedResources.delete(actor.schoolId, id);
    await record(this.deps, {
      actor,
      schoolId: actor.schoolId,
      action: 'resource_unshared',
      targetId: id,
    });
    return ok(true);
  }
}

/** A share as a teacher sees it in the library: the author named for that teacher. */
export interface LibraryCard {
  readonly resource: SharedResource;
  readonly author: string;
  readonly own: boolean;
}

const cardFor = (actor: User, resource: SharedResource): LibraryCard => ({
  resource,
  author: authorLabel(resource, actor.schoolId),
  own: resource.teacherId === actor.id,
});

export interface Library {
  readonly results: readonly LibraryCard[];
  /** The teacher's own shares, in any status. */
  readonly mine: readonly SharedResource[];
}

/** The library: shares the teacher may open that match the filters, and the teacher's own. */
export class BrowseLibrary {
  constructor(private readonly deps: SharingDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly filter: SharedFilter;
    readonly order: SharedOrder;
  }): Promise<Library> {
    const { actor } = input;
    const [results, mine] = await Promise.all([
      this.deps.sharedResources.browse(actor.schoolId, input.filter, input.order, maxLibraryShown),
      this.deps.sharedResources.listByTeacher(actor.schoolId, actor.id),
    ]);
    return { results: results.map((r) => cardFor(actor, r)), mine };
  }
}

export interface SharedResourcePage extends LibraryCard {
  /** Whether the teacher may report it: someone else's, not reported by them yet. */
  readonly canReport: boolean;
  readonly reported: boolean;
  /** The teacher's classes, for copying a project into one. */
  readonly classes: readonly Pick<Class, 'id' | 'name'>[];
}

/** One share a teacher may open (or their own, in any status). */
async function openable(
  deps: SharingDeps,
  actor: User,
  id: SharedResourceId,
): Promise<SharedResource | null> {
  const own = await deps.sharedResources.findById(actor.schoolId, id);
  if (own !== null && own.teacherId === actor.id) return own;
  return deps.sharedResources.findVisible(actor.schoolId, id);
}

export class GetSharedResource {
  constructor(private readonly deps: SharingDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly id: SharedResourceId;
  }): Promise<Result<SharedResourcePage, UseCaseError>> {
    const { actor, id } = input;
    const resource = await openable(this.deps, actor, id);
    if (resource === null) return fail('not_found');
    const card = cardFor(actor, resource);
    const [reported, classes] = await Promise.all([
      card.own ? Promise.resolve(false) : this.deps.resourceReports.hasReported(id, actor.id),
      this.deps.classes.listByTeacher(actor.schoolId, actor.id),
    ]);
    return ok({
      ...card,
      canReport: !card.own && !reported,
      reported,
      classes: [...classes]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((c) => ({ id: c.id, name: c.name })),
    });
  }
}

export interface CopyMade {
  readonly kind: SharedKind;
  /** The new plan, game, rubric or project. */
  readonly id: string;
}

/** Makes the teacher their own copy of a share they may open. */
export class CopySharedResource {
  constructor(private readonly deps: SharingDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly id: SharedResourceId;
    readonly classId: ClassId | null;
    readonly timeZone: string;
  }): Promise<Result<CopyMade, UseCaseError>> {
    const { actor, id } = input;
    const resource = await openable(this.deps, actor, id);
    if (resource === null) return fail('not_found');
    const { kind } = resource.content;
    const made = await sourceFor(kind).copy(
      this.deps,
      { actor, resource, classId: input.classId, timeZone: input.timeZone },
      resource.content,
    );
    if (!made.ok) return made;
    await this.deps.sharedResources.countCopy(resource.id);
    await record(this.deps, {
      actor,
      schoolId: actor.schoolId,
      action: 'resource_copied',
      targetId: made.value,
    });
    return ok({ kind, id: made.value });
  }
}

/** A teacher tells the owner a share they can see has a problem; once per teacher and share. */
export class ReportSharedResource {
  constructor(private readonly deps: SharingDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly id: SharedResourceId;
    readonly reason: string;
    readonly note: string | null;
  }): Promise<Result<true, UseCaseError>> {
    const { actor, id } = input;
    const resource = await this.deps.sharedResources.findVisible(actor.schoolId, id);
    if (resource === null) return fail('not_found');
    if (await this.deps.resourceReports.hasReported(id, actor.id)) return ok(true);
    const report = newReport({
      id: this.deps.ids.next() as ResourceReportId,
      reporter: actor,
      resource,
      reason: input.reason,
      note: input.note,
      now: this.deps.clock.now(),
    });
    if (!report.ok) return report;
    await this.deps.resourceReports.save(report.value);
    return ok(true);
  }
}

/** A share as the super admin sees it: with its school's name (and the full author name). */
export interface AdminShare {
  readonly resource: SharedResource;
  readonly schoolName: string;
}

export interface AdminReport {
  readonly report: ResourceReport;
  readonly share: AdminShare | null;
}

export interface AdminLibrary {
  readonly pending: readonly AdminShare[];
  readonly reports: readonly AdminReport[];
  /** Every share, newest first. */
  readonly all: readonly AdminShare[];
}

/** Super admin: shares waiting for review, open reports, and every school's shares. */
export class GetAdminLibrary {
  constructor(private readonly deps: SharingDeps) {}

  isOpenTo(actor: User): boolean {
    return requireSuperAdmin(actor).ok;
  }

  async execute(input: { readonly actor: User }): Promise<Result<AdminLibrary, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const [pending, reports, all] = await Promise.all([
      this.deps.sharedResources.listAll('pending', maxAdminListed),
      this.deps.resourceReports.listAll(maxAdminListed),
      this.deps.sharedResources.listAll(null, maxAdminListed),
    ]);
    const reported = await Promise.all(
      reports.map((r) => this.deps.sharedResources.findAny(r.resourceId)),
    );
    const shares = [...pending, ...all, ...reported.filter((r) => r !== null)];
    const names = new Map<string, string>();
    for (const schoolId of new Set(shares.map((r) => r.schoolId))) {
      names.set(schoolId, (await this.deps.schools.findById(schoolId))?.name ?? '');
    }
    const withSchool = (resource: SharedResource): AdminShare => ({
      resource,
      schoolName: names.get(resource.schoolId) ?? '',
    });
    return ok({
      pending: pending.map(withSchool),
      reports: reports.map((report, index) => {
        const resource = reported[index] ?? null;
        return { report, share: resource === null ? null : withSchool(resource) };
      }),
      all: all.map(withSchool),
    });
  }
}

export const adminShareActions = ['approve', 'decline', 'hide', 'restore', 'dismiss'] as const;
export type AdminShareAction = (typeof adminShareActions)[number];

const loggedAs: Readonly<Record<Exclude<AdminShareAction, 'dismiss'>, AuditAction>> = {
  approve: 'resource_approved',
  decline: 'resource_declined',
  hide: 'resource_hidden',
  restore: 'resource_restored',
};

/**
 * Super admin: approves or declines a share waiting for review, hides or shows a share again,
 * or dismisses its reports. Hiding also clears the reports; each change is logged in the
 * author's school.
 */
export class ModerateShare {
  constructor(private readonly deps: SharingDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly id: SharedResourceId;
    readonly action: AdminShareAction;
    readonly note: string | null;
  }): Promise<Result<SharedResource, UseCaseError>> {
    const { actor, id, action, note } = input;
    const allowed = requireSuperAdmin(actor);
    if (!allowed.ok) return allowed;
    const resource = await this.deps.sharedResources.findAny(id);
    if (resource === null) return fail('not_found');
    if (action === 'dismiss') {
      await this.deps.resourceReports.deleteForResource(id);
      return ok(resource);
    }
    const now = this.deps.clock.now();
    const changed = {
      approve: () => reviewShared(resource, 'approve', null, now),
      decline: () => reviewShared(resource, 'decline', note, now),
      hide: () => hideShared(resource, note, now),
      restore: () => restoreShared(resource, now),
    }[action]();
    if (!changed.ok) return changed;
    await this.deps.sharedResources.save(changed.value);
    if (action === 'hide') await this.deps.resourceReports.deleteForResource(id);
    await record(this.deps, {
      actor,
      schoolId: resource.schoolId,
      action: loggedAs[action],
      targetId: id,
    });
    return ok(changed.value);
  }
}
