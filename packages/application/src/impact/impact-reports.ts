import {
  approvalActions,
  approvalsByAction,
  checkImpactInput,
  compareDates,
  impactCode,
  impactFingerprintText,
  impactTotals,
  isImpactShareOpen,
  localDateIn,
  measurePeriod,
  ok,
  periodBefore,
  pilotGoalKinds,
  pilotMeasures,
  pilotsInPeriod,
  publishImpactReport,
  setImpactInTotals,
  setImpactSummary,
  shareImpactReport,
  stopSharingImpact,
  supportImpact,
  timeSaved,
  type Class,
  type ImpactChoice,
  type ImpactContent,
  type ImpactInput,
  type ImpactReport,
  type ImpactReportId,
  type ImpactTotals,
  type LocalDate,
  type PilotPeriod,
  type Result,
  type School,
  type SchoolId,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  IdGenerator,
  ImpactReportRepository,
  PilotRepository,
  RandomTokenGenerator,
  SchoolRepository,
  TokenHasher,
  UserRepository,
} from '@thp/ports';
import {
  requireOpenSchool,
  type SchoolAccessDeps as OpenSchoolDeps,
} from '../accounts/school-access.ts';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import { mayManageSchool, mayViewSchool, type SchoolAccessDeps } from '../admin/school-access.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { loadPeriodData, type PeriodDataDeps } from '../pilots/period-data.ts';

/** The most reports the super admin's list shows. */
export const maxListedImpactReports = 500;

export type ImpactDeps = SchoolAccessDeps & {
  readonly impactReports: ImpactReportRepository;
  readonly tokenHasher: TokenHasher;
};

type MeasureDeps = ImpactDeps &
  PeriodDataDeps & {
    readonly classes: ClassRepository;
    readonly users: UserRepository;
    readonly schools: SchoolRepository;
    readonly pilots: PilotRepository;
    readonly clock: Clock;
  };

/** A report as its pages show it: whether its numbers still match its fingerprint, and its code. */
export interface ImpactView {
  readonly report: ImpactReport;
  readonly verified: boolean;
  readonly code: string;
}

export interface ImpactPage {
  readonly today: LocalDate;
  /** Whether the person makes and changes reports (a principal only views). */
  readonly canManage: boolean;
  /** Newest first. */
  readonly reports: readonly ImpactReport[];
  /** The school's classes, in name order, to choose from. */
  readonly classes: readonly { readonly id: Class['id']; readonly name: string }[];
}

const byName = (a: Class, b: Class) => a.name.localeCompare(b.name);

const within = (day: LocalDate, period: PilotPeriod): boolean =>
  compareDates(day, period.from) >= 0 && compareDates(day, period.to) <= 0;

async function viewOf(deps: ImpactDeps, report: ImpactReport): Promise<ImpactView> {
  const fingerprint = await deps.tokenHasher.hash(impactFingerprintText(report));
  return {
    report,
    verified: fingerprint === report.fingerprint,
    code: impactCode(report.fingerprint),
  };
}

/** Every number a report shows, measured now from the school's recorded results. */
async function measure(
  deps: MeasureDeps,
  schoolId: SchoolId,
  choice: ImpactChoice,
  timeZone: string,
): Promise<ImpactContent> {
  const [all, users, school, pilots] = await Promise.all([
    deps.classes.listBySchool(schoolId),
    deps.users.listBySchool(schoolId),
    deps.schools.findById(schoolId),
    deps.pilots.listBySchool(schoolId),
  ]);
  const sorted = [...all].sort(byName);
  const everyClass = choice.classIds.length === 0;
  const classes = everyClass ? sorted : sorted.filter((c) => choice.classIds.includes(c.id));
  const { during } = choice;
  const before = periodBefore(during);
  const { data, plans } = await loadPeriodData(deps, {
    schoolId,
    classes,
    everyClass,
    from: before.from,
    to: during.to,
    timeZone,
    actions: approvalActions,
  });
  const names = new Map<string, string>(users.map((u) => [u.id, u.name]));
  return {
    schoolName: school?.name ?? '',
    title: choice.title,
    before,
    during,
    everyClass,
    classes: classes.map((c) => ({
      id: c.id,
      name: c.name,
      teacher: names.get(c.teacherId) ?? '',
    })),
    measures: pilotMeasures(
      pilotGoalKinds.map((kind) => ({ kind, target: null })),
      measurePeriod(data, before),
      measurePeriod(data, during),
    ),
    support: supportImpact(plans.filter((p) => within(p.approvedOn, during))),
    approvals: approvalsByAction(data.approvals, during),
    timeSaved: timeSaved(data.approvals.filter((a) => within(a.day, during))),
    pilots: pilotsInPeriod(pilots, during),
  };
}

/** Checks the actor runs the school and what they chose; then measures it. */
async function measured(
  deps: MeasureDeps,
  actor: User,
  input: ImpactInput,
  timeZone: string,
): Promise<Result<ImpactContent, UseCaseError>> {
  if (!(await mayManageSchool(deps, actor))) return fail('forbidden');
  const classes = await deps.classes.listBySchool(actor.schoolId);
  const choice = checkImpactInput(input, {
    today: localDateIn(deps.clock.now(), timeZone),
    schoolClasses: classes.map((c) => c.id),
  });
  if (!choice.ok) return choice;
  return ok(await measure(deps, actor.schoolId, choice.value, timeZone));
}

/**
 * TeacherHubPro 2.0: the school's impact reports page, for whoever runs the school and its
 * principal, who only views. Counts only, from recorded results: never a student's name.
 */
export class GetImpactReports {
  constructor(private readonly deps: MeasureDeps) {}

  isOpenTo(actor: User): Promise<boolean> {
    return mayViewSchool(this.deps, actor);
  }

  async execute(input: {
    readonly actor: User;
    readonly timeZone: string;
  }): Promise<Result<ImpactPage, UseCaseError>> {
    const { actor } = input;
    if (!(await this.isOpenTo(actor))) return fail('forbidden');
    const [reports, classes] = await Promise.all([
      this.deps.impactReports.listBySchool(actor.schoolId),
      this.deps.classes.listBySchool(actor.schoolId),
    ]);
    return ok({
      today: localDateIn(this.deps.clock.now(), input.timeZone),
      canManage: await mayManageSchool(this.deps, actor),
      reports,
      classes: [...classes].sort(byName).map((c) => ({ id: c.id, name: c.name })),
    });
  }
}

/** What a report would show, measured now, before the school publishes it. Nothing is saved. */
export class PreviewImpactReport {
  constructor(private readonly deps: MeasureDeps) {}

  execute(input: {
    readonly actor: User;
    readonly timeZone: string;
    readonly input: ImpactInput;
  }): Promise<Result<ImpactContent, UseCaseError>> {
    return measured(this.deps, input.actor, input.input, input.timeZone);
  }
}

/** Measures the period, freezes the numbers and seals them with their fingerprint. */
export class PublishImpactReport {
  constructor(private readonly deps: MeasureDeps & { readonly ids: IdGenerator }) {}

  async execute(input: {
    readonly actor: User;
    readonly timeZone: string;
    readonly input: ImpactInput;
  }): Promise<Result<ImpactReport, UseCaseError>> {
    const content = await measured(this.deps, input.actor, input.input, input.timeZone);
    if (!content.ok) return content;
    const facts = {
      id: this.deps.ids.next() as ImpactReportId,
      schoolId: input.actor.schoolId,
    };
    const now = this.deps.clock.now();
    const sealed = { ...facts, publishedAt: now, content: content.value };
    const fingerprint = await this.deps.tokenHasher.hash(impactFingerprintText(sealed));
    const report = publishImpactReport(facts, content.value, fingerprint, now);
    await this.deps.impactReports.save(report);
    return ok(report);
  }
}

/**
 * One report, for its page and its printable copy. A super admin opens any school's by naming
 * the school; everyone else, only their own school's.
 */
export class GetImpactReport {
  constructor(private readonly deps: ImpactDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly reportId: ImpactReportId;
    readonly schoolId?: SchoolId | undefined;
  }): Promise<Result<ImpactView & { readonly canManage: boolean }, UseCaseError>> {
    const { actor } = input;
    if (!(await mayViewSchool(this.deps, actor))) return fail('forbidden');
    const schoolId =
      actor.role === 'super_admin' && input.schoolId !== undefined
        ? input.schoolId
        : actor.schoolId;
    const report = await this.deps.impactReports.findById(schoolId, input.reportId);
    if (report === null) return fail('not_found');
    return ok({
      ...(await viewOf(this.deps, report)),
      canManage: report.schoolId === actor.schoolId && (await mayManageSchool(this.deps, actor)),
    });
  }
}

/** Checks the actor runs the school and returns the report asked for. */
async function managed(
  deps: ImpactDeps,
  actor: User,
  reportId: ImpactReportId,
): Promise<Result<ImpactReport, UseCaseError>> {
  if (!(await mayManageSchool(deps, actor))) return fail('forbidden');
  const report = await deps.impactReports.findById(actor.schoolId, reportId);
  return report === null ? fail('not_found') : ok(report);
}

interface ReportRef {
  readonly actor: User;
  readonly reportId: ImpactReportId;
}

/** The school's own summary, shown as theirs; it is not part of the sealed numbers. */
export class SetImpactSummary {
  constructor(private readonly deps: ImpactDeps & { readonly clock: Clock }) {}

  async execute(
    input: ReportRef & { readonly summary: string },
  ): Promise<Result<ImpactReport, UseCaseError>> {
    const report = await managed(this.deps, input.actor, input.reportId);
    if (!report.ok) return report;
    const changed = setImpactSummary(report.value, input.summary, this.deps.clock.now());
    if (!changed.ok) return changed;
    await this.deps.impactReports.save(changed.value);
    return changed;
  }
}

/** Whether TeacherHubPro may count the report, without the school's name, in its totals. */
export class SetImpactInTotals {
  constructor(private readonly deps: ImpactDeps & { readonly clock: Clock }) {}

  async execute(
    input: ReportRef & { readonly inTotals: boolean },
  ): Promise<Result<ImpactReport, UseCaseError>> {
    const report = await managed(this.deps, input.actor, input.reportId);
    if (!report.ok) return report;
    const changed = setImpactInTotals(report.value, input.inTotals, this.deps.clock.now());
    await this.deps.impactReports.save(changed);
    return ok(changed);
  }
}

/**
 * A new share link for a year, replacing any earlier one. The token is returned once, to show;
 * only its hash is kept.
 */
export class ShareImpactReport {
  constructor(
    private readonly deps: ImpactDeps & {
      readonly clock: Clock;
      readonly tokens: RandomTokenGenerator;
    },
  ) {}

  async execute(
    input: ReportRef,
  ): Promise<Result<{ readonly report: ImpactReport; readonly token: string }, UseCaseError>> {
    const report = await managed(this.deps, input.actor, input.reportId);
    if (!report.ok) return report;
    const token = this.deps.tokens.generate();
    const shared = shareImpactReport(
      report.value,
      await this.deps.tokenHasher.hash(token),
      this.deps.clock.now(),
    );
    await this.deps.impactReports.save(shared);
    return ok({ report: shared, token });
  }
}

/** Turns the share link off; it opens nothing after. */
export class StopSharingImpactReport {
  constructor(private readonly deps: ImpactDeps & { readonly clock: Clock }) {}

  async execute(input: ReportRef): Promise<Result<ImpactReport, UseCaseError>> {
    const report = await managed(this.deps, input.actor, input.reportId);
    if (!report.ok) return report;
    const stopped = stopSharingImpact(report.value, this.deps.clock.now());
    await this.deps.impactReports.save(stopped);
    return ok(stopped);
  }
}

/** Removes a report; the school's own results are untouched. */
export class DeleteImpactReport {
  constructor(private readonly deps: ImpactDeps) {}

  async execute(input: ReportRef): Promise<Result<true, UseCaseError>> {
    const report = await managed(this.deps, input.actor, input.reportId);
    if (!report.ok) return report;
    await this.deps.impactReports.delete(input.actor.schoolId, input.reportId);
    return ok(true);
  }
}

/**
 * The read-only report a share link opens, without signing in: only while the link is on and
 * unexpired, and while the school's trial or plan runs, like every other link.
 */
export class ViewSharedImpactReport {
  constructor(private readonly deps: ImpactDeps & OpenSchoolDeps) {}

  async execute(input: { readonly token: string }): Promise<Result<ImpactView, UseCaseError>> {
    const report = await this.deps.impactReports.findByShareHash(
      await this.deps.tokenHasher.hash(input.token),
    );
    if (report === null || !isImpactShareOpen(report, this.deps.clock.now())) {
      return fail('not_found');
    }
    const open = await requireOpenSchool(this.deps, report.schoolId);
    if (!open.ok) return open;
    return ok(await viewOf(this.deps, report));
  }
}

export interface ImpactListRow {
  readonly report: ImpactReport;
  readonly school: School | null;
}

/** The super admin's list of every school's reports, and the totals from those agreed to count. */
export class ListAllImpactReports {
  constructor(
    private readonly deps: {
      readonly impactReports: ImpactReportRepository;
      readonly schools: SchoolRepository;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
  }): Promise<
    Result<{ readonly rows: ImpactListRow[]; readonly totals: ImpactTotals }, UseCaseError>
  > {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const reports = await this.deps.impactReports.listAll(maxListedImpactReports);
    const ids = [...new Set(reports.map((r) => r.schoolId))];
    const schools = new Map(
      await Promise.all(ids.map(async (id) => [id, await this.deps.schools.findById(id)] as const)),
    );
    return ok({
      rows: reports.map((report) => ({ report, school: schools.get(report.schoolId) ?? null })),
      totals: impactTotals(reports),
    });
  }
}
