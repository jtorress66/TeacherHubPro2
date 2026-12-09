import {
  createProgressReport,
  ok,
  progressCounts,
  rateRules,
  signProgressReport,
  type ClassId,
  type ProgressBatchId,
  type ProgressReport,
  type ProgressReportId,
  type ProgressSnapshot,
  type Result,
  type SchoolId,
  type Student,
  type StudentId,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  IdGenerator,
  Mailer,
  MailTemplates,
  PortalLinkRepository,
  ProgressReportRepository,
  RateLimiter,
  SampleSchoolReader,
  SchoolRepository,
  StudentRepository,
  TokenHasher,
} from '@thp/ports';
import { refuseInSampleSchool } from '../accounts/sample-school.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { GetReportCards, type ReportCard, type ReportCardDeps } from '../gradebook/report-cards.ts';
import { openFamilyLink, type FamilyLinkDeps } from '../portals/family-link.ts';
import { issueFamilyLink, type PortalDeps } from '../portals/portal-links.ts';
import { byName } from '../students/roster-order.ts';

interface ProgressDeps {
  readonly classes: ClassRepository;
  readonly students: StudentRepository;
  readonly progressReports: ProgressReportRepository;
}

/** What the family reads: the report card's teacher-confirmed grades, attendance and comment. */
const snapshotOf = (className: string, card: ReportCard): ProgressSnapshot => ({
  className,
  categories: card.categories.map(({ category, result }) => ({
    name: category.name,
    weightPercent: category.weightPercent,
    percentage: result.percentage,
  })),
  overall: card.summary.overall,
  letter: card.summary.letter,
  attendance: {
    present: card.attendance.summary.present,
    absent: card.attendance.summary.absent,
    tardy: card.attendance.summary.tardy,
    excused: card.attendance.summary.excused,
    rate: card.attendance.rate,
    days: card.attendance.days,
  },
  comment: card.comment,
});

/**
 * Sends every student's family a progress report: a copy of their report card as it is now. Only
 * the class's teacher, or whoever runs the school, may send; later changes never alter a copy.
 */
export class SendProgressReports {
  constructor(
    private readonly deps: ReportCardDeps &
      ProgressDeps & { readonly ids: IdGenerator; readonly clock: Clock },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
    readonly title: string;
  }): Promise<Result<{ batchId: ProgressBatchId; sent: number }, UseCaseError>> {
    const { deps } = this;
    const found = await new GetReportCards(deps).execute(input);
    if (!found.ok) return found;
    const { cls, cards } = found.value;
    const batchId = deps.ids.next() as ProgressBatchId;
    const sentAt = deps.clock.now();
    const reports: ProgressReport[] = [];
    for (const card of cards) {
      const made = createProgressReport({
        id: deps.ids.next() as ProgressReportId,
        batchId,
        schoolId: cls.schoolId,
        classId: cls.id,
        studentId: card.student.id,
        authorId: input.actor.id,
        title: input.title,
        snapshot: snapshotOf(cls.name, card),
        sentAt,
      });
      if (!made.ok) return made;
      reports.push(made.value);
    }
    if (reports.length === 0) return fail('not_found');
    for (const report of reports) await deps.progressReports.save(report);
    return ok({ batchId, sent: reports.length });
  }
}

/** One sending, as the teacher sees it in a list. */
export interface ProgressBatch {
  readonly batchId: ProgressBatchId;
  readonly title: string;
  readonly sentAt: Date;
  readonly signed: number;
  readonly waiting: number;
}

/** A class's sendings, newest first, with how many families have signed. */
export class ListProgressBatches {
  constructor(private readonly deps: ProgressDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
  }): Promise<Result<ProgressBatch[], UseCaseError>> {
    const found = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!found.ok) return found;
    const reports = await this.deps.progressReports.listByClass(
      found.value.schoolId,
      input.classId,
    );
    const batches = new Map<ProgressBatchId, { first: ProgressReport; all: ProgressReport[] }>();
    for (const report of reports) {
      const batch = batches.get(report.batchId);
      if (batch === undefined) batches.set(report.batchId, { first: report, all: [report] });
      else batch.all.push(report);
    }
    return ok(
      [...batches.values()].map(({ first, all }) => ({
        batchId: first.batchId,
        title: first.title,
        sentAt: first.sentAt,
        ...progressCounts(all),
      })),
    );
  }
}

/** One student's report in a sending, with the signature once given. */
export interface ProgressRow {
  readonly student: Student;
  readonly report: ProgressReport;
}

export interface ProgressBatchDetail {
  readonly title: string;
  readonly sentAt: Date;
  readonly rows: readonly ProgressRow[];
}

async function findBatch(
  deps: ProgressDeps,
  actor: User,
  classId: ClassId,
  batchId: ProgressBatchId,
): Promise<Result<ProgressBatchDetail, UseCaseError>> {
  const found = await findManagedClass(deps.classes, actor, classId);
  if (!found.ok) return found;
  const reports = (await deps.progressReports.listByBatch(found.value.schoolId, batchId)).filter(
    (r) => r.classId === classId,
  );
  const first = reports[0];
  if (first === undefined) return fail('not_found');
  const roster = [...(await deps.students.listByClass(found.value.schoolId, classId))].sort(byName);
  const reportOf = new Map(reports.map((r) => [r.studentId, r]));
  const rows = roster.flatMap((student) => {
    const report = reportOf.get(student.id);
    return report === undefined ? [] : [{ student, report }];
  });
  return ok({ title: first.title, sentAt: first.sentAt, rows });
}

/** One sending, student by student: who has signed, with the name and time, and who is waiting. */
export class GetProgressBatch {
  constructor(private readonly deps: ProgressDeps) {}

  execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
    readonly batchId: ProgressBatchId;
  }): Promise<Result<ProgressBatchDetail, UseCaseError>> {
    return findBatch(this.deps, input.actor, input.classId, input.batchId);
  }
}

/**
 * Emails a fresh family link to every family that has not signed yet, in the family's language.
 * A new link replaces the family's earlier one, as when a teacher emails it.
 */
export class RemindProgressFamilies {
  constructor(
    private readonly deps: ProgressDeps &
      PortalDeps & {
        readonly schools: SchoolRepository;
        readonly mailer: Mailer;
        readonly mailTemplates: MailTemplates;
        readonly sampleSchools: SampleSchoolReader;
      },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
    readonly batchId: ProgressBatchId;
  }): Promise<Result<{ sent: number; noEmail: number }, UseCaseError>> {
    const { deps } = this;
    const { actor } = input;
    const open = await refuseInSampleSchool(deps.sampleSchools, actor.schoolId);
    if (!open.ok) return open;
    const found = await findBatch(deps, actor, input.classId, input.batchId);
    if (!found.ok) return found;
    const cls = await deps.classes.findById(actor.schoolId, input.classId);
    if (cls === null) return fail('not_found');
    const school = await deps.schools.findById(actor.schoolId);
    let sent = 0;
    let noEmail = 0;
    for (const { student } of found.value.rows.filter((row) => row.report.signedAt === null)) {
      const to = student.parentEmail;
      if (to === null) {
        noEmail += 1;
        continue;
      }
      const language = student.familyLanguage ?? actor.language;
      const issued = await issueFamilyLink(deps, cls, student, language, to);
      const mailed = await deps.mailer.send({
        to,
        ...deps.mailTemplates.progressReminder({
          language,
          firstName: student.firstName,
          schoolName: school?.name ?? '',
          title: found.value.title,
          url: issued.url,
        }),
      });
      if (mailed.ok) sent += 1;
    }
    return ok({ sent, noEmail });
  }
}

/** The progress reports a family has been sent for their child, newest first. */
export const familyProgressReports = (
  deps: { readonly progressReports: ProgressReportRepository },
  schoolId: SchoolId,
  studentId: StudentId,
): Promise<readonly ProgressReport[]> => deps.progressReports.listByStudent(schoolId, studentId);

/**
 * A family signs, typing their name, to say they have read their child's progress report. It is
 * signed once; one link signs a limited number of times a day.
 */
export class SignProgressReport {
  constructor(
    private readonly deps: FamilyLinkDeps & {
      readonly progressReports: ProgressReportRepository;
      readonly portalLinks: PortalLinkRepository;
      readonly tokenHasher: TokenHasher;
      readonly rateLimiter: RateLimiter;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    readonly token: string;
    readonly reportId: ProgressReportId;
    readonly signedName: string;
  }): Promise<Result<ProgressReport, UseCaseError>> {
    const { deps } = this;
    const at = deps.clock.now();
    const opened = await openFamilyLink(deps, input.token);
    if (!opened.ok) return opened;
    const link = opened.value;
    const report = await deps.progressReports.find(link.schoolId, input.reportId);
    if (report?.studentId !== link.studentId) return fail('not_found');
    const signed = signProgressReport(report, input.signedName, at);
    if (!signed.ok) return 'field' in signed.error ? signed : fail('already_signed');
    const allowed = await deps.rateLimiter.hit({
      key: `family-progress:${link.id}`,
      ...rateRules.familyConsent,
      at,
    });
    if (!allowed) return fail('rate_limited');
    await deps.progressReports.save(signed.value);
    return ok(signed.value);
  }
}
