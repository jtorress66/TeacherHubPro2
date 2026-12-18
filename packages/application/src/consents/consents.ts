import {
  consentCounts,
  consentStatus,
  createConsentAnswer,
  createConsentRequest,
  defaultConsentRules,
  latestAnswer,
  mayPostConsent,
  mayRemoveConsent,
  ok,
  rateRules,
  type Class,
  type ClassId,
  type ConsentAnswer,
  type ConsentAnswerId,
  type ConsentCounts,
  type ConsentRequest,
  type ConsentRequestId,
  type ConsentRules,
  type ConsentStatus,
  type Poster,
  type Result,
  type SchoolId,
  type Student,
  type StudentId,
  type User,
  viewsSchool,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  ConsentAnswerRepository,
  ConsentRequestRepository,
  IdGenerator,
  Mailer,
  MailTemplates,
  PortalLinkRepository,
  RateLimiter,
  SampleSchoolReader,
  SchoolRepository,
  StudentRepository,
  SubscriptionRepository,
  TokenHasher,
} from '@thp/ports';
import { refuseInSampleSchool } from '../accounts/sample-school.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { openFamilyLink, type FamilyLinkDeps } from '../portals/family-link.ts';
import { SchoolManagementPolicy } from '../policies/school-management.ts';
import { issueFamilyLink, type PortalDeps } from '../portals/portal-links.ts';
import { byName } from '../students/roster-order.ts';

interface ConsentDeps {
  readonly consentRequests: ConsentRequestRepository;
  readonly consentAnswers: ConsentAnswerRepository;
  readonly classes: ClassRepository;
  readonly students: StudentRepository;
  readonly subscriptions: SubscriptionRepository;
}

const posterOf = async (deps: ConsentDeps, actor: User): Promise<Poster> => ({
  id: actor.id,
  managesSchool: await new SchoolManagementPolicy(deps).allows(actor, actor.schoolId),
});

/**
 * The classes whose answers a person sees for a request: whoever runs the school sees every
 * class it is for; a teacher sees only their own classes among them.
 */
function classesInView(
  poster: Poster,
  request: ConsentRequest,
  classes: readonly Class[],
): Class[] {
  return classes
    .filter((cls) => request.classId === null || cls.id === request.classId)
    .filter((cls) => poster.managesSchool || cls.teacherId === poster.id)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Whether a person sees a request at all: the whole school's, or a class they may see. */
const visibleTo = (request: ConsentRequest, inView: readonly Class[]): boolean =>
  request.classId === null || inView.length > 0;

/** One student a request is for, with the newest answer their family gave. */
export interface ConsentRow {
  readonly student: Student;
  readonly className: string;
  readonly latest: ConsentAnswer | null;
  readonly status: ConsentStatus;
}

async function rowsFor(
  deps: ConsentDeps,
  request: ConsentRequest,
  inView: readonly Class[],
): Promise<ConsentRow[]> {
  const answers = await deps.consentAnswers.listByRequest(request.schoolId, request.id);
  const rows: ConsentRow[] = [];
  for (const cls of inView) {
    const roster = [...(await deps.students.listByClass(request.schoolId, cls.id))].sort(byName);
    for (const student of roster) {
      const latest = latestAnswer(answers.filter((a) => a.studentId === student.id));
      rows.push({ student, className: cls.name, latest, status: consentStatus(latest) });
    }
  }
  return rows;
}

/** A request the person may see, with the classes and students in their view. */
async function findVisible(
  deps: ConsentDeps,
  actor: User,
  requestId: ConsentRequestId,
): Promise<Result<{ request: ConsentRequest; rows: ConsentRow[] }, UseCaseError>> {
  const request = await deps.consentRequests.find(actor.schoolId, requestId);
  if (request === null) return fail('not_found');
  const poster = await posterOf(deps, actor);
  const inView = classesInView(poster, request, await deps.classes.listBySchool(actor.schoolId));
  if (!visibleTo(request, inView)) return fail('not_found');
  return ok({ request, rows: await rowsFor(deps, request, inView) });
}

/** Asks the whole school's families, or one class's, for a yes or no. */
export class PostConsentRequest {
  constructor(
    private readonly deps: ConsentDeps & { readonly ids: IdGenerator; readonly clock: Clock },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId | null;
    readonly kind: string;
    readonly title: string;
    readonly details: string;
    readonly dueDate: string | null;
  }): Promise<Result<ConsentRequest, UseCaseError>> {
    const { actor } = input;
    const { deps } = this;
    const cls =
      input.classId === null ? null : await deps.classes.findById(actor.schoolId, input.classId);
    if (input.classId !== null && cls === null) return fail('not_found');
    const audience =
      cls === null
        ? ({ kind: 'school' } as const)
        : ({ kind: 'class', teacherId: cls.teacherId } as const);
    if (!mayPostConsent(await posterOf(deps, actor), audience)) return fail('forbidden');
    const made = createConsentRequest({
      id: deps.ids.next() as ConsentRequestId,
      schoolId: actor.schoolId,
      classId: cls?.id ?? null,
      authorId: actor.id,
      kind: input.kind,
      title: input.title,
      details: input.details,
      dueDate: input.dueDate,
      postedAt: deps.clock.now(),
    });
    if (!made.ok) return made;
    await deps.consentRequests.save(made.value);
    return ok(made.value);
  }
}

/** Deletes a request with every answer to it. */
export class DeleteConsentRequest {
  constructor(private readonly deps: ConsentDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly requestId: ConsentRequestId;
  }): Promise<Result<true, UseCaseError>> {
    const { actor } = input;
    const request = await this.deps.consentRequests.find(actor.schoolId, input.requestId);
    if (request === null) return fail('not_found');
    if (!mayRemoveConsent(await posterOf(this.deps, actor), request)) return fail('forbidden');
    await this.deps.consentRequests.remove(actor.schoolId, request.id);
    return ok(true);
  }
}

export interface ConsentListRow {
  readonly request: ConsentRequest;
  /** Null for the whole school. */
  readonly className: string | null;
  readonly canRemove: boolean;
  /** Among the students this person sees. */
  readonly counts: ConsentCounts;
}

export interface ConsentList {
  readonly canPostToSchool: boolean;
  /** Whether this person runs the school, and so may change its rules. */
  readonly canSetRules: boolean;
  /** What families must agree to first in this school. */
  readonly rules: ConsentRules;
  /** The classes this person may ask. */
  readonly classes: readonly Class[];
  /** Newest first. */
  readonly requests: readonly ConsentListRow[];
}

/** The requests a staff member sees, with how many families approved, declined or still wait. */
export class ListConsentRequests {
  constructor(private readonly deps: ConsentDeps & { readonly schools: SchoolRepository }) {}

  async execute(input: { readonly actor: User }): Promise<ConsentList> {
    const { actor } = input;
    const { deps } = this;
    const poster = await posterOf(deps, actor);
    const classes = await deps.classes.listBySchool(actor.schoolId);
    const requests: ConsentListRow[] = [];
    for (const request of await deps.consentRequests.listBySchool(actor.schoolId)) {
      const inView = classesInView(poster, request, classes);
      if (!visibleTo(request, inView)) continue;
      const rows = await rowsFor(deps, request, inView);
      requests.push({
        request,
        className: classes.find((cls) => cls.id === request.classId)?.name ?? null,
        canRemove: mayRemoveConsent(poster, request),
        counts: consentCounts(rows.map((row) => row.status)),
      });
    }
    const school = await deps.schools.findById(actor.schoolId);
    return {
      canPostToSchool: poster.managesSchool,
      canSetRules: poster.managesSchool,
      rules: school?.consent ?? defaultConsentRules,
      classes: classes.filter((cls) =>
        mayPostConsent(poster, { kind: 'class', teacherId: cls.teacherId }),
      ),
      requests,
    };
  }
}

/** One class's answers to a request, as counts only. */
export interface ConsentOverviewClass {
  readonly classId: ClassId;
  readonly className: string;
  readonly counts: ConsentCounts;
}

export interface ConsentOverviewRow {
  readonly request: ConsentRequest;
  readonly counts: ConsentCounts;
  /** By class name. */
  readonly classes: readonly ConsentOverviewClass[];
}

export interface ConsentOverview {
  /** Whether the viewer may open each request (whoever runs the school; not a principal). */
  readonly canOpen: boolean;
  /** Newest first. */
  readonly requests: readonly ConsentOverviewRow[];
}

/**
 * Every consent request in the school with how many families approved, declined or still wait,
 * per class: counts only, never a student's or family's name. For the school's admins, owner and
 * principal; the privacy center shows it.
 */
export class GetConsentOverview {
  constructor(private readonly deps: ConsentDeps) {}

  async execute(input: { readonly actor: User }): Promise<Result<ConsentOverview, UseCaseError>> {
    const { actor } = input;
    const poster = await posterOf(this.deps, actor);
    if (!poster.managesSchool && !viewsSchool(actor, actor.schoolId)) return fail('forbidden');
    const all = await this.deps.classes.listBySchool(actor.schoolId);
    const classes = [...all].sort((a, b) => a.name.localeCompare(b.name));
    const requests: ConsentOverviewRow[] = [];
    for (const request of await this.deps.consentRequests.listBySchool(actor.schoolId)) {
      const asked = classes.filter((cls) => request.classId === null || cls.id === request.classId);
      const answers = await this.deps.consentAnswers.listByRequest(request.schoolId, request.id);
      const rows: ConsentOverviewClass[] = [];
      const every: ConsentStatus[] = [];
      for (const cls of asked) {
        const roster = await this.deps.students.listByClass(request.schoolId, cls.id);
        const statuses = roster.map((student) =>
          consentStatus(latestAnswer(answers.filter((a) => a.studentId === student.id))),
        );
        every.push(...statuses);
        rows.push({ classId: cls.id, className: cls.name, counts: consentCounts(statuses) });
      }
      requests.push({ request, counts: consentCounts(every), classes: rows });
    }
    return ok({ canOpen: poster.managesSchool, requests });
  }
}

export interface ConsentAnswers {
  readonly request: ConsentRequest;
  /** Students waiting first, then those who declined, then those who approved; by name within. */
  readonly rows: readonly ConsentRow[];
  readonly counts: ConsentCounts;
  /** Every answer of the students in view, oldest first: the record, with changed minds. */
  readonly history: readonly ConsentAnswer[];
}

const statusOrder: Readonly<Record<ConsentStatus, number>> = {
  waiting: 0,
  declined: 1,
  approved: 2,
};

/** Each student a request is for, with their family's answer and the full record. */
export class GetConsentAnswers {
  constructor(private readonly deps: ConsentDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly requestId: ConsentRequestId;
  }): Promise<Result<ConsentAnswers, UseCaseError>> {
    const found = await findVisible(this.deps, input.actor, input.requestId);
    if (!found.ok) return found;
    const { request, rows } = found.value;
    const inView = new Set<string>(rows.map((row) => row.student.id));
    const answers = await this.deps.consentAnswers.listByRequest(request.schoolId, request.id);
    return ok({
      request,
      rows: rows
        .map((row, index) => ({ row, index }))
        .sort((a, b) => statusOrder[a.row.status] - statusOrder[b.row.status] || a.index - b.index)
        .map(({ row }) => row),
      counts: consentCounts(rows.map((row) => row.status)),
      history: answers.filter((answer) => inView.has(answer.studentId)),
    });
  }
}

export interface Reminded {
  readonly sent: number;
  /** Families that could not be reminded: the student has no family email address. */
  readonly noEmail: number;
}

/**
 * Emails a fresh family link to every family still waiting (or to one family), in the family's
 * language. A new link replaces the family's earlier one, as when a teacher emails it.
 */
export class RemindConsentFamilies {
  constructor(
    private readonly deps: ConsentDeps &
      PortalDeps & {
        readonly schools: SchoolRepository;
        readonly mailer: Mailer;
        readonly mailTemplates: MailTemplates;
        readonly sampleSchools: SampleSchoolReader;
      },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly requestId: ConsentRequestId;
    /** Just this student's family, whatever their answer; otherwise every family still waiting. */
    readonly studentId?: StudentId;
  }): Promise<Result<Reminded, UseCaseError>> {
    const { actor } = input;
    const { deps } = this;
    const open = await refuseInSampleSchool(deps.sampleSchools, actor.schoolId);
    if (!open.ok) return open;
    const found = await findVisible(deps, actor, input.requestId);
    if (!found.ok) return found;
    const { request, rows } = found.value;
    const chosen =
      input.studentId === undefined
        ? rows.filter((row) => row.status === 'waiting')
        : rows.filter((row) => row.student.id === input.studentId);
    if (input.studentId !== undefined && chosen.length === 0) return fail('not_found');
    const school = await deps.schools.findById(actor.schoolId);
    let sent = 0;
    let noEmail = 0;
    for (const { student } of chosen) {
      const to = student.parentEmail;
      const cls = await deps.classes.findById(actor.schoolId, student.classId);
      if (to === null || cls === null) {
        noEmail += 1;
        continue;
      }
      const language = student.familyLanguage ?? actor.language;
      const issued = await issueFamilyLink(deps, cls, student, language, to);
      const mailed = await deps.mailer.send({
        to,
        ...deps.mailTemplates.consentReminder({
          language,
          firstName: student.firstName,
          schoolName: school?.name ?? '',
          title: request.title,
          url: issued.url,
        }),
      });
      if (mailed.ok) sent += 1;
    }
    return ok({ sent, noEmail });
  }
}

/** What a family sees: each request for them, newest first, with their newest answer. */
export interface FamilyConsent {
  readonly request: ConsentRequest;
  readonly latest: ConsentAnswer | null;
}

export async function familyConsents(
  deps: {
    readonly consentRequests: ConsentRequestRepository;
    readonly consentAnswers: ConsentAnswerRepository;
  },
  schoolId: SchoolId,
  link: { readonly classId: ClassId; readonly studentId: StudentId },
): Promise<FamilyConsent[]> {
  const requests = (await deps.consentRequests.listBySchool(schoolId)).filter(
    (r) => r.classId === null || r.classId === link.classId,
  );
  const answers = await deps.consentAnswers.listByStudent(schoolId, link.studentId);
  return requests.map((request) => ({
    request,
    latest: latestAnswer(answers.filter((a) => a.requestId === request.id)),
  }));
}

/**
 * A family answers a request for their child, typing their name as their signature. They may
 * answer again to change their mind; every answer is kept. One link answers a limited number of
 * times a day.
 */
export class AnswerConsent {
  constructor(
    private readonly deps: FamilyLinkDeps & {
      readonly consentRequests: ConsentRequestRepository;
      readonly consentAnswers: ConsentAnswerRepository;
      readonly portalLinks: PortalLinkRepository;
      readonly tokenHasher: TokenHasher;
      readonly rateLimiter: RateLimiter;
      readonly ids: IdGenerator;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    readonly token: string;
    readonly requestId: ConsentRequestId;
    readonly decision: string;
    readonly signedName: string;
  }): Promise<Result<ConsentAnswer, UseCaseError>> {
    const { deps } = this;
    const at = deps.clock.now();
    const opened = await openFamilyLink(deps, input.token);
    if (!opened.ok) return opened;
    const link = opened.value;
    const request = await deps.consentRequests.find(link.schoolId, input.requestId);
    if (request === null || (request.classId !== null && request.classId !== link.classId)) {
      return fail('not_found');
    }
    const made = createConsentAnswer({
      id: deps.ids.next() as ConsentAnswerId,
      schoolId: link.schoolId,
      requestId: request.id,
      studentId: link.studentId,
      decision: input.decision,
      signedName: input.signedName,
      answeredAt: at,
    });
    if (!made.ok) return made;
    const allowed = await deps.rateLimiter.hit({
      key: `family-consent:${link.id}`,
      ...rateRules.familyConsent,
      at,
    });
    if (!allowed) return fail('rate_limited');
    await deps.consentAnswers.save(made.value);
    return ok(made.value);
  }
}
