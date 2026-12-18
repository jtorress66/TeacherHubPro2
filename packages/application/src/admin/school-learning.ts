import {
  addDays,
  classSkills,
  compareDates,
  defaultCompareDays,
  evidenceAsOf,
  followUpResults,
  instantIn,
  isReviewDue,
  localDateIn,
  maxCompareDays,
  ok,
  parseLocalDate,
  savedMinutes,
  schoolLearningTotals,
  schoolSkills,
  supportImpact,
  supportNeeds,
  timeSaved,
  type Class,
  type ClassId,
  type LocalDate,
  type Result,
  type SchoolLearningTotals,
  type SchoolSkill,
  type SupportImpact,
  type SupportNeeds,
  type TimeSaved,
  type TimeSavingAction,
  type User,
} from '@thp/domain';
import type {
  ApprovalLogReader,
  ClassRepository,
  Clock,
  SupportPlanRepository,
  UserRepository,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { loadClassEvidence, type ClassEvidenceDeps } from '../students/class-evidence.ts';
import { mayViewSchool, type SchoolAccessDeps } from './school-access.ts';

/** The most approvals read for the time-saved estimate. */
const maxApprovalsRead = 20_000;

export type SchoolLearningDeps = SchoolAccessDeps &
  ClassEvidenceDeps & {
    readonly classes: ClassRepository;
    readonly users: UserRepository;
    readonly supportPlans: SupportPlanRepository;
    readonly auditLog: ApprovalLogReader;
    readonly clock: Clock;
  };

/** Which classes the dashboard counts; empty means all. */
export interface SchoolLearningFilter {
  readonly grade: string;
  readonly subject: string;
  readonly classId: string;
}

export interface SchoolLearningClass {
  readonly cls: Class;
  readonly teacher: string;
  readonly needs: SupportNeeds;
  /** Plans past their review date without a recorded outcome. */
  readonly plansWaiting: number;
}

export interface SchoolLearning {
  readonly today: LocalDate;
  /** The day the skills are compared with, and activity is counted from. */
  readonly since: LocalDate;
  readonly filter: SchoolLearningFilter;
  readonly options: {
    readonly grades: readonly string[];
    readonly subjects: readonly string[];
    readonly classes: readonly { readonly id: ClassId; readonly name: string }[];
  };
  /** In name order: never ranked by results. */
  readonly classes: readonly SchoolLearningClass[];
  readonly skills: readonly SchoolSkill[];
  readonly totals: SchoolLearningTotals;
  /** Plans approved since the day compared with. */
  readonly impact: SupportImpact;
  /** The whole school's estimate since then, whatever the filter. */
  readonly timeSaved: TimeSaved;
}

const distinct = (values: readonly (string | null)[]): string[] =>
  [...new Set(values.flatMap((v) => (v === null || v.trim() === '' ? [] : [v.trim()])))].sort(
    (a, b) => a.localeCompare(b),
  );

/** The day to compare with: the one asked for when valid, else {@link defaultCompareDays} ago. */
function compareDay(asked: string | null, today: LocalDate): LocalDate {
  const fallback = addDays(today, -defaultCompareDays);
  if (asked === null || asked === '') return fallback;
  const parsed = parseLocalDate('since', asked);
  if (!parsed.ok) return fallback;
  const day = parsed.value;
  const tooOld = compareDates(day, addDays(today, -maxCompareDays)) < 0;
  return tooOld || compareDates(day, today) >= 0 ? fallback : day;
}

/**
 * The school learning dashboard, for the school's admins, owner and principal: skill levels across classes
 * now and on an earlier day, support needs by class, whether support plans worked, and the time
 * approved AI work saved. Counts only, from teacher-confirmed results; never a student's name,
 * and a class shows levels only when enough of its students have one.
 */
export class GetSchoolLearning {
  constructor(private readonly deps: SchoolLearningDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly timeZone: string;
    readonly since: string | null;
    readonly filter: SchoolLearningFilter;
  }): Promise<Result<SchoolLearning, UseCaseError>> {
    const { actor, filter } = input;
    if (!(await mayViewSchool(this.deps, actor))) return fail('forbidden');
    const today = localDateIn(this.deps.clock.now(), input.timeZone);
    const since = compareDay(input.since, today);
    const [all, users] = await Promise.all([
      this.deps.classes.listBySchool(actor.schoolId),
      this.deps.users.listBySchool(actor.schoolId),
    ]);
    const sorted = [...all].sort((a, b) => a.name.localeCompare(b.name));
    const chosen = sorted.filter(
      (cls) =>
        (filter.grade === '' || cls.grade?.trim() === filter.grade) &&
        (filter.subject === '' || cls.subject?.trim() === filter.subject) &&
        (filter.classId === '' || cls.id === filter.classId),
    );
    const names = new Map<string, string>(users.map((u) => [u.id, u.name]));
    const perClass = await Promise.all(
      chosen.map(async (cls) => {
        const [evidence, plans] = await Promise.all([
          loadClassEvidence(this.deps, cls),
          this.deps.supportPlans.listByClass(cls.schoolId, cls.id),
        ]);
        const recent = plans.filter(
          (p) => compareDates(localDateIn(p.approvedAt, input.timeZone), since) >= 0,
        );
        return {
          row: {
            cls,
            teacher: names.get(cls.teacherId) ?? '',
            needs: supportNeeds(evidence),
            plansWaiting: plans.filter((p) => p.outcome === null && isReviewDue(p, today)).length,
          },
          skills: {
            classId: cls.id,
            now: classSkills(evidence),
            then: classSkills(evidenceAsOf(evidence, since)),
          },
          plans: recent.map((plan) => {
            const check = evidence.assignments.find((a) => a.id === plan.followUpAssignmentId);
            return {
              plan,
              results: check === undefined ? null : followUpResults(plan, check, evidence),
            };
          }),
        };
      }),
    );
    const skills = schoolSkills(perClass.map((c) => c.skills));
    const events = await this.deps.auditLog.listApprovals(
      actor.schoolId,
      {
        actions: Object.keys(savedMinutes) as TimeSavingAction[],
        from: instantIn(since, 0, 0, input.timeZone),
      },
      maxApprovalsRead,
    );
    return ok({
      today,
      since,
      filter,
      options: {
        grades: distinct(all.map((c) => c.grade)),
        subjects: distinct(all.map((c) => c.subject)),
        classes: sorted.map((c) => ({ id: c.id, name: c.name })),
      },
      classes: perClass.map((c) => c.row),
      skills,
      totals: schoolLearningTotals(
        skills,
        perClass.map((c) => c.row.needs),
      ),
      impact: supportImpact(perClass.flatMap((c) => c.plans)),
      timeSaved: timeSaved(events),
    });
  }
}
