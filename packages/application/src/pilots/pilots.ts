import {
  compareDates,
  finishPilot,
  instantIn,
  invalid,
  isPilotOver,
  localDateIn,
  measurePeriod,
  newPilot,
  ok,
  pilotMeasures,
  pilotPeriods,
  pilotStatus,
  savedMinutes,
  setPilotLesson,
  type Class,
  type LocalDate,
  type Pilot,
  type PilotClass,
  type PilotClassData,
  type PilotData,
  type PilotId,
  type PilotInput,
  type PilotMeasure,
  type PilotPeriod,
  type PilotReport,
  type PilotStatus,
  type Result,
  type School,
  type SchoolId,
  type TimeSavingAction,
  type User,
} from '@thp/domain';
import type {
  ApprovalLogReader,
  AttendanceSessionRepository,
  ClassRepository,
  Clock,
  IdGenerator,
  PilotRepository,
  SchoolRepository,
  SupportPlanRepository,
  UserRepository,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import { mayManageSchool, mayViewSchool, type SchoolAccessDeps } from '../admin/school-access.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { loadClassEvidence, type ClassEvidenceDeps } from '../students/class-evidence.ts';

/** The most approvals read for the hours saved. */
const maxApprovalsRead = 20_000;

/** The most pilots the super admin's list shows. */
export const maxListedPilots = 200;

export type PilotDeps = SchoolAccessDeps &
  ClassEvidenceDeps & {
    readonly pilots: PilotRepository;
    readonly classes: ClassRepository;
    readonly users: UserRepository;
    readonly supportPlans: SupportPlanRepository;
    readonly attendanceSessions: AttendanceSessionRepository;
    readonly auditLog: ApprovalLogReader;
    readonly clock: Clock;
  };

/** A pilot as the page shows it: live measures while it runs, the frozen report once finished. */
export interface PilotView {
  readonly pilot: Pilot;
  readonly status: PilotStatus;
  /** Null before the pilot has begun. */
  readonly periods: { readonly before: PilotPeriod; readonly after: PilotPeriod } | null;
  readonly classes: readonly PilotClass[];
  /** Null before the pilot has begun. */
  readonly measures: readonly PilotMeasure[] | null;
}

export interface PilotPage {
  readonly today: LocalDate;
  /** Whether the person sets up and finishes pilots (a principal only views). */
  readonly canManage: boolean;
  /** The pilot that hasn't finished, if any. */
  readonly current: PilotView | null;
  /** Finished pilots, newest first. */
  readonly finished: readonly Pilot[];
  /** The school's classes, in name order, to choose from. */
  readonly classes: readonly { readonly id: Class['id']; readonly name: string }[];
}

const byName = (a: Class, b: Class) => a.name.localeCompare(b.name);

/** The classes taking part: the ones chosen, or every class when none were. */
async function pilotClasses(deps: PilotDeps, pilot: Pilot): Promise<Class[]> {
  const all = [...(await deps.classes.listBySchool(pilot.schoolId))].sort(byName);
  return pilot.classIds.length === 0 ? all : all.filter((c) => pilot.classIds.includes(c.id));
}

async function namedClasses(deps: PilotDeps, pilot: Pilot, classes: readonly Class[]) {
  const users = await deps.users.listBySchool(pilot.schoolId);
  const names = new Map<string, string>(users.map((u) => [u.id, u.name]));
  return classes.map((c) => ({ id: c.id, name: c.name, teacher: names.get(c.teacherId) ?? '' }));
}

/** Everything the measures read, for the classes taking part, from the first day measured on. */
async function pilotData(
  deps: PilotDeps,
  pilot: Pilot,
  classes: readonly Class[],
  from: LocalDate,
  to: LocalDate,
  timeZone: string,
): Promise<PilotData> {
  const perClass = await Promise.all(
    classes.map(async (cls) => {
      const [evidence, work, attendance, plans] = await Promise.all([
        loadClassEvidence(deps, cls),
        deps.assignments.listByClass(cls.schoolId, cls.id),
        deps.attendanceSessions.listByClass(cls.schoolId, cls.id, { from, to }),
        deps.supportPlans.listByClass(cls.schoolId, cls.id),
      ]);
      const dated = work.filter((w) => w.dueDate !== null);
      const grades =
        dated.length === 0
          ? []
          : await deps.grades.listByAssignments(
              cls.schoolId,
              dated.map((w) => w.id),
            );
      const data: PilotClassData = {
        evidence,
        work: dated.map((w) => ({ id: w.id, dueDate: w.dueDate })),
        grades,
        attendance,
      };
      return { data, plans };
    }),
  );
  const ids = new Set<string>(classes.map((c) => c.id));
  const events = await deps.auditLog.listApprovals(
    pilot.schoolId,
    {
      actions: Object.keys(savedMinutes) as TimeSavingAction[],
      from: instantIn(from, 0, 0, timeZone),
    },
    maxApprovalsRead,
  );
  return {
    classes: perClass.map((c) => c.data),
    plans: perClass.flatMap((c) =>
      c.plans.map((plan) => ({
        approvedOn: localDateIn(plan.approvedAt, timeZone),
        outcome: plan.outcome,
      })),
    ),
    // With chosen classes, approved work counts when it belongs to one of them.
    approvals: events
      .filter(
        (event) =>
          pilot.classIds.length === 0 || (event.classId !== null && ids.has(event.classId)),
      )
      .map((event) => ({
        action: event.action,
        count: event.count,
        day: localDateIn(event.at, timeZone),
      })),
  };
}

/** The report as it stands today; null before the pilot has begun. */
async function reportOf(
  deps: PilotDeps,
  pilot: Pilot,
  today: LocalDate,
  timeZone: string,
): Promise<PilotReport | null> {
  const periods = pilotPeriods(pilot, today);
  if (periods === null) return null;
  const classes = await pilotClasses(deps, pilot);
  const data = await pilotData(
    deps,
    pilot,
    classes,
    periods.before.from,
    periods.after.to,
    timeZone,
  );
  return {
    ...periods,
    classes: await namedClasses(deps, pilot, classes),
    measures: pilotMeasures(
      pilot.goals,
      measurePeriod(data, periods.before),
      measurePeriod(data, periods.after),
    ),
  };
}

/** Freezes the report; nothing changes it after. */
async function finish(
  deps: PilotDeps,
  pilot: Pilot,
  today: LocalDate,
  timeZone: string,
): Promise<Result<Pilot, UseCaseError>> {
  const report = await reportOf(deps, pilot, today, timeZone);
  if (report === null) return invalid('pilot', 'not_allowed');
  const finished = finishPilot(pilot, report, deps.clock.now());
  if (!finished.ok) return finished;
  await deps.pilots.save(finished.value);
  return finished;
}

/** A pilot past its end date finishes the first time anyone looks at it. */
async function upToDate(
  deps: PilotDeps,
  pilot: Pilot,
  today: LocalDate,
  timeZone: string,
): Promise<Pilot> {
  if (!isPilotOver(pilot, today)) return pilot;
  const finished = await finish(deps, pilot, today, timeZone);
  return finished.ok ? finished.value : pilot;
}

async function viewOf(
  deps: PilotDeps,
  pilot: Pilot,
  today: LocalDate,
  timeZone: string,
): Promise<PilotView> {
  const status = pilotStatus(pilot, today);
  if (pilot.report !== null) {
    const { before, after, classes, measures } = pilot.report;
    return { pilot, status, periods: { before, after }, classes, measures };
  }
  const report = await reportOf(deps, pilot, today, timeZone);
  return {
    pilot,
    status,
    periods: report === null ? null : { before: report.before, after: report.after },
    classes: report?.classes ?? (await namedClasses(deps, pilot, await pilotClasses(deps, pilot))),
    measures: report?.measures ?? null,
  };
}

const todayIn = (deps: PilotDeps, timeZone: string) => localDateIn(deps.clock.now(), timeZone);

/**
 * TeacherHubPro 2.0: the school's pilot page, for whoever runs the school and its principal, who
 * only views. The pilot that hasn't finished, with its goals measured so far, and those that have.
 * Counts only, from recorded results: never a student's name.
 */
export class GetPilots {
  constructor(private readonly deps: PilotDeps) {}

  isOpenTo(actor: User): Promise<boolean> {
    return mayViewSchool(this.deps, actor);
  }

  async execute(input: {
    readonly actor: User;
    readonly timeZone: string;
  }): Promise<Result<PilotPage, UseCaseError>> {
    const { actor, timeZone } = input;
    if (!(await this.isOpenTo(actor))) return fail('forbidden');
    const today = todayIn(this.deps, timeZone);
    const stored = await this.deps.pilots.listBySchool(actor.schoolId);
    const pilots = await Promise.all(
      stored.map((pilot) => upToDate(this.deps, pilot, today, timeZone)),
    );
    const running = pilots.find((pilot) => pilot.finishedAt === null);
    const classes = [...(await this.deps.classes.listBySchool(actor.schoolId))].sort(byName);
    return ok({
      today,
      canManage: await mayManageSchool(this.deps, actor),
      current: running === undefined ? null : await viewOf(this.deps, running, today, timeZone),
      finished: pilots.filter((pilot) => pilot.finishedAt !== null),
      classes: classes.map((c) => ({ id: c.id, name: c.name })),
    });
  }
}

/**
 * One pilot, for its report page: live while it runs, frozen once finished. A super admin opens
 * any school's pilot by naming the school; everyone else, only their own school's.
 */
export class GetPilot {
  constructor(private readonly deps: PilotDeps & { readonly schools: SchoolRepository }) {}

  async execute(input: {
    readonly actor: User;
    readonly pilotId: PilotId;
    readonly timeZone: string;
    readonly schoolId?: SchoolId | undefined;
  }): Promise<Result<PilotView & { readonly schoolName: string }, UseCaseError>> {
    const { actor, timeZone } = input;
    if (!(await mayViewSchool(this.deps, actor))) return fail('forbidden');
    const schoolId =
      actor.role === 'super_admin' && input.schoolId !== undefined
        ? input.schoolId
        : actor.schoolId;
    const stored = await this.deps.pilots.findById(schoolId, input.pilotId);
    if (stored === null) return fail('not_found');
    const today = todayIn(this.deps, timeZone);
    const pilot = await upToDate(this.deps, stored, today, timeZone);
    const school = await this.deps.schools.findById(schoolId);
    return ok({
      ...(await viewOf(this.deps, pilot, today, timeZone)),
      schoolName: school?.name ?? '',
    });
  }
}

/** Checks the actor runs the school and returns the pilot asked for. */
async function managed(
  deps: PilotDeps,
  actor: User,
  pilotId: PilotId,
): Promise<Result<Pilot, UseCaseError>> {
  if (!(await mayManageSchool(deps, actor))) return fail('forbidden');
  const pilot = await deps.pilots.findById(actor.schoolId, pilotId);
  return pilot === null ? fail('not_found') : ok(pilot);
}

/** Whoever runs the school sets up a pilot: one at a time, over its own classes. */
export class CreatePilot {
  constructor(private readonly deps: PilotDeps & { readonly ids: IdGenerator }) {}

  async execute(input: {
    readonly actor: User;
    readonly timeZone: string;
    readonly input: PilotInput;
  }): Promise<Result<Pilot, UseCaseError>> {
    const { actor, timeZone } = input;
    if (!(await mayManageSchool(this.deps, actor))) return fail('forbidden');
    const today = todayIn(this.deps, timeZone);
    const [pilots, classes] = await Promise.all([
      this.deps.pilots.listBySchool(actor.schoolId),
      this.deps.classes.listBySchool(actor.schoolId),
    ]);
    const current = await Promise.all(
      pilots.map((pilot) => upToDate(this.deps, pilot, today, timeZone)),
    );
    const pilot = newPilot(
      { id: this.deps.ids.next() as PilotId, schoolId: actor.schoolId },
      input.input,
      {
        today,
        running: current.some((p) => p.finishedAt === null),
        schoolClasses: classes.map((c) => c.id),
      },
      this.deps.clock.now(),
    );
    if (!pilot.ok) return pilot;
    await this.deps.pilots.save(pilot.value);
    return pilot;
  }
}

/** Finishes a pilot early, freezing its report as it stands today. */
export class FinishPilot {
  constructor(private readonly deps: PilotDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly pilotId: PilotId;
    readonly timeZone: string;
  }): Promise<Result<Pilot, UseCaseError>> {
    const pilot = await managed(this.deps, input.actor, input.pilotId);
    if (!pilot.ok) return pilot;
    const today = todayIn(this.deps, input.timeZone);
    // A pilot past its end is measured to its end date, not to today.
    const day = compareDates(today, pilot.value.endDate) > 0 ? pilot.value.endDate : today;
    return finish(this.deps, pilot.value, day, input.timeZone);
  }
}

/** "What we learned", in the school's own words, once the pilot has finished. */
export class SetPilotLesson {
  constructor(private readonly deps: PilotDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly pilotId: PilotId;
    readonly lesson: string;
  }): Promise<Result<Pilot, UseCaseError>> {
    const pilot = await managed(this.deps, input.actor, input.pilotId);
    if (!pilot.ok) return pilot;
    const changed = setPilotLesson(pilot.value, input.lesson, this.deps.clock.now());
    if (!changed.ok) return changed;
    await this.deps.pilots.save(changed.value);
    return changed;
  }
}

/** Removes a pilot, running or finished; the school's own results are untouched. */
export class DeletePilot {
  constructor(private readonly deps: PilotDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly pilotId: PilotId;
  }): Promise<Result<true, UseCaseError>> {
    const pilot = await managed(this.deps, input.actor, input.pilotId);
    if (!pilot.ok) return pilot;
    await this.deps.pilots.delete(input.actor.schoolId, input.pilotId);
    return ok(true);
  }
}

export interface PilotListRow {
  readonly pilot: Pilot;
  readonly school: School | null;
}

/** The super admin's list of every school's pilots, newest first. */
export class ListAllPilots {
  constructor(
    private readonly deps: { readonly pilots: PilotRepository; readonly schools: SchoolRepository },
  ) {}

  async execute(input: { readonly actor: User }): Promise<Result<PilotListRow[], UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const pilots = await this.deps.pilots.listAll(maxListedPilots);
    const ids = [...new Set(pilots.map((p) => p.schoolId))];
    const schools = new Map(
      await Promise.all(ids.map(async (id) => [id, await this.deps.schools.findById(id)] as const)),
    );
    return ok(pilots.map((pilot) => ({ pilot, school: schools.get(pilot.schoolId) ?? null })));
  }
}
