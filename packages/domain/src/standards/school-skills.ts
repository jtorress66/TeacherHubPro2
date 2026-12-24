import type { ClassId } from '../shared/ids.ts';
import { compareDates, type LocalDate } from '../shared/local-date.ts';
import type { ClassSkill, ClassSkillsInput } from './class-skills.ts';
import type { FollowUpResults } from './follow-up.ts';
import type { StandardInfo } from './standards-list.ts';
import { studentSkills, type SkillLevel } from './student-skills.ts';
import { supportOutcomes, type SupportOutcome, type SupportPlan } from './support-plan.ts';

/**
 * A class's results on a standard are shown to school leaders only when at least this many of
 * its students have a level, so no child can be picked out from a small group.
 */
export const minStudentsShown = 5;

/** The dashboard compares with this many days ago unless the admin picks another day. */
export const defaultCompareDays = 30;

/** The furthest back the dashboard compares. */
export const maxCompareDays = 365;

export type LevelCounts = Readonly<Record<SkillLevel, number>>;

/** Students with a level (not "not enough evidence yet"). */
export const levelled = (counts: LevelCounts): number =>
  counts.reteach + counts.practice + counts.demonstrated;

const percentOf = (part: number, whole: number): number | null =>
  whole === 0 ? null : Math.round((part / whole) * 100);

/** The counts, or null when too few students have a level to show them. */
export const shownCounts = (counts: LevelCounts): LevelCounts | null =>
  levelled(counts) >= minStudentsShown ? counts : null;

/**
 * A class's work as it stood on a day: graded work due by then. Undated work counts as old, as
 * it does for skill levels, so it is in both the "then" and the "now".
 */
export function evidenceAsOf<T extends ClassSkillsInput>(input: T, date: LocalDate): T {
  return {
    ...input,
    assignments: input.assignments.filter(
      (a) => a.dueDate === null || compareDates(a.dueDate, date) <= 0,
    ),
  };
}

type SkillCounts = Pick<ClassSkill, 'standard' | 'counts'>;

/** One class on one standard; null counts mean too few students to show. */
export interface SchoolSkillClass {
  readonly classId: ClassId;
  readonly counts: LevelCounts | null;
}

/** One standard across the school, from the classes big enough to show. */
export interface SchoolSkill {
  readonly standard: StandardInfo;
  /** Over the classes shown only, so a hidden class can't be worked out from the total. */
  readonly counts: LevelCounts;
  readonly classes: readonly SchoolSkillClass[];
  /** Whole percent of levelled students at "demonstrated"; null when none are shown. */
  readonly demonstrated: number | null;
  /** The same on the day compared with; null without enough students then. */
  readonly demonstratedThen: number | null;
  /** Now minus then, in percentage points; null unless both are known. */
  readonly change: number | null;
}

const zero = (): Record<SkillLevel, number> => ({
  reteach: 0,
  practice: 0,
  demonstrated: 0,
  not_enough: 0,
});

const add = (total: Record<SkillLevel, number>, counts: LevelCounts) => {
  total.reteach += counts.reteach;
  total.practice += counts.practice;
  total.demonstrated += counts.demonstrated;
  total.not_enough += counts.not_enough;
};

/**
 * Every standard the classes test, across the school: each class's levels when it has enough
 * students to show, the school's levels over those classes, and the share at "demonstrated" now
 * and on the day compared with. Most students needing reteaching first; classes keep their order.
 */
export function schoolSkills(
  classes: readonly {
    readonly classId: ClassId;
    readonly now: readonly SkillCounts[];
    readonly then: readonly SkillCounts[];
  }[],
): SchoolSkill[] {
  const codes = new Map<string, StandardInfo>();
  for (const cls of classes) {
    for (const skill of cls.now) {
      if (!codes.has(skill.standard.code)) codes.set(skill.standard.code, skill.standard);
    }
  }
  const rows = [...codes.values()].map((standard, index) => {
    const now = zero();
    const then = zero();
    const perClass = classes.flatMap((cls): SchoolSkillClass[] => {
      const skill = cls.now.find((s) => s.standard.code === standard.code);
      if (skill === undefined) return [];
      const shown = shownCounts(skill.counts);
      if (shown !== null) add(now, shown);
      const earlier = cls.then.find((s) => s.standard.code === standard.code);
      const shownThen = earlier === undefined ? null : shownCounts(earlier.counts);
      if (shownThen !== null) add(then, shownThen);
      return [{ classId: cls.classId, counts: shown }];
    });
    const demonstrated = percentOf(now.demonstrated, levelled(now));
    const demonstratedThen = percentOf(then.demonstrated, levelled(then));
    return {
      index,
      row: {
        standard,
        counts: now,
        classes: perClass,
        demonstrated,
        demonstratedThen,
        change:
          demonstrated === null || demonstratedThen === null
            ? null
            : demonstrated - demonstratedThen,
      },
    };
  });
  return rows
    .sort(
      (a, b) =>
        b.row.counts.reteach - a.row.counts.reteach ||
        b.row.counts.practice - a.row.counts.practice ||
        a.index - b.index,
    )
    .map((entry) => entry.row);
}

/** How a class's students stand over all its standards, counted once each. */
export interface SupportNeeds {
  /** Students with a level on at least one standard. */
  readonly levelled: number;
  /** Each student once, by their lowest level: null when too few students to show. */
  readonly groups: {
    /** Needing reteaching on at least one standard. */
    readonly targeted: number;
    /** Needing practice on at least one standard, and reteaching on none. */
    readonly reinforcement: number;
    /** Demonstrated on every standard with a level. */
    readonly onTrack: number;
  } | null;
}

/** A class's support needs, each student counted once, by the student page's own levels. */
export function supportNeeds(input: ClassSkillsInput): SupportNeeds {
  let targeted = 0;
  let reinforcement = 0;
  let onTrack = 0;
  for (const student of input.students) {
    const mine = <T extends { readonly studentId: string }>(rows: readonly T[]) =>
      rows.filter((row) => row.studentId === student.id);
    const levels = studentSkills({
      assignments: input.assignments,
      grades: mine(input.grades),
      submissions: mine(input.submissions),
      practice: mine(input.practice),
    }).map((skill) => skill.level);
    if (levels.includes('reteach')) targeted += 1;
    else if (levels.includes('practice')) reinforcement += 1;
    else if (levels.includes('demonstrated')) onTrack += 1;
  }
  const count = targeted + reinforcement + onTrack;
  return {
    levelled: count,
    groups: count >= minStudentsShown ? { targeted, reinforcement, onTrack } : null,
  };
}

/** Whether the school's support plans worked, from follow-up checks and teachers' verdicts. */
export interface SupportImpact {
  readonly approved: number;
  /** Plans whose follow-up check has at least one confirmed result. */
  readonly checked: number;
  readonly outcomes: Readonly<Record<SupportOutcome, number>>;
  /** Students with a score both when their plan was approved and on its check. */
  readonly compared: number;
  /** Null when fewer than {@link minStudentsShown} students were compared. */
  readonly movedUp: number | null;
  /** Whole points over the students compared; null when too few. */
  readonly averageChange: number | null;
}

export function supportImpact(
  plans: readonly {
    readonly plan: Pick<SupportPlan, 'outcome'>;
    readonly results: FollowUpResults | null;
  }[],
): SupportImpact {
  const outcomes = Object.fromEntries(supportOutcomes.map((o) => [o, 0])) as Record<
    SupportOutcome,
    number
  >;
  for (const { plan } of plans) if (plan.outcome !== null) outcomes[plan.outcome] += 1;
  const rows = plans.flatMap(({ results }) => results?.rows ?? []);
  const changes = rows.flatMap((row) => (row.change === null ? [] : [row.change]));
  const enough = changes.length >= minStudentsShown;
  const rank = (level: string | null) =>
    level === null ? -1 : ['reteach', 'practice', 'demonstrated'].indexOf(level);
  return {
    approved: plans.length,
    checked: plans.filter(({ results }) => (results?.withResult ?? 0) > 0).length,
    outcomes,
    compared: changes.length,
    movedUp: enough
      ? rows.filter(
          (row) =>
            row.beforeLevel !== null &&
            row.afterLevel !== null &&
            rank(row.afterLevel) > rank(row.beforeLevel),
        ).length
      : null,
    averageChange: enough
      ? Math.round(changes.reduce((sum, c) => sum + c, 0) / changes.length)
      : null,
  };
}

/** The dashboard's headline: students with a level, and the share of results at "demonstrated". */
export interface SchoolLearningTotals {
  readonly students: number;
  /** Student-and-standard results counted, over the classes shown. */
  readonly results: number;
  readonly demonstrated: number | null;
}

export function schoolLearningTotals(
  skills: readonly SchoolSkill[],
  needs: readonly SupportNeeds[],
): SchoolLearningTotals {
  const results = skills.reduce((sum, s) => sum + levelled(s.counts), 0);
  return {
    students: needs.reduce((sum, n) => sum + n.levelled, 0),
    results,
    demonstrated: percentOf(
      skills.reduce((sum, s) => sum + s.counts.demonstrated, 0),
      results,
    ),
  };
}
