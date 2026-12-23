import type {
  AssignmentId,
  ClassId,
  QuestionId,
  SchoolId,
  StudentId,
  SupportPlanId,
  UserId,
} from '../shared/ids.ts';
import { addDays, compareDates, parseLocalDate, type LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import {
  invalid,
  isWholeNumberIn,
  maxShortTextLength,
  outOfRange,
  requiredText,
  type ValidationError,
} from '../shared/validation.ts';
import { studentSupports, type StudentSupport } from '../students/student-profile.ts';
import type { SkillAssignment, SkillLevel, SkillSubmission } from './student-skills.ts';

/** The groups a plan is made for: targeted support, reinforcement and enrichment. */
export const supportLevels = [
  'reteach',
  'practice',
  'demonstrated',
] as const satisfies readonly SkillLevel[];
export type SupportLevel = (typeof supportLevels)[number];

export const isSupportLevel = (value: unknown): value is SupportLevel =>
  (supportLevels as readonly unknown[]).includes(value);

/** What a plan can ask the app to make, each with a tool the teacher already has. */
export const supportMaterials = ['worksheet', 'quiz', 'game'] as const;
export type SupportMaterial = (typeof supportMaterials)[number];

export const maxSupportActivities = 4;
export const activityMinutesRange = { min: 5, max: 60 } as const;
/** How many days after approval the AI may suggest a review. */
export const reviewDaysRange = { min: 3, max: 30 } as const;
/** How far ahead the teacher may set the review. */
export const maxReviewDaysAhead = 60;
export const maxStrategyLength = 1000;
export const maxActivityLength = 300;
export const maxCheckLength = 500;

/**
 * The supports a plan may suggest: all but the two a plan should not decide, one that changes how
 * work is graded and one the whole school must turn on first.
 */
export const suggestableSupports: readonly StudentSupport[] = studentSupports.filter(
  (support) => support !== 'spelling_not_counted' && support !== 'spoken_answers',
);
export const maxSuggestedSupports = 3;
export const maxSupportReasonLength = 160;

/** A support the AI suggests for the skill, and why; the teacher picks who gets it, if anyone. */
export interface SuggestedSupport {
  readonly support: StudentSupport;
  readonly reason: string;
}

/** A support the teacher turned on with the plan, and for whom. */
export interface PlanSupport {
  readonly support: StudentSupport;
  readonly students: readonly StudentId[];
}

export interface SupportActivity {
  readonly text: string;
  readonly minutes: number;
}

/** What a plan says: the parts the AI drafts and the teacher edits. */
export interface SupportPlanContent {
  readonly goal: string;
  readonly strategy: string;
  readonly activities: readonly SupportActivity[];
  readonly materials: readonly SupportMaterial[];
  readonly check: string;
}

/** The AI's draft: the plan, and when it suggests checking whether it worked. */
export interface SupportPlanDraft extends SupportPlanContent {
  readonly reviewInDays: number;
  readonly supports: readonly SuggestedSupport[];
}

/**
 * A support plan the teacher approved for one group on one standard. It keeps who was in the
 * group when it was approved, so a later check can compare the same students.
 */
export interface SupportPlan extends SupportPlanContent {
  readonly id: SupportPlanId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  readonly teacherId: UserId;
  readonly standard: string;
  readonly level: SupportLevel;
  readonly students: readonly StudentId[];
  readonly reviewDate: LocalDate;
  readonly approvedAt: Date;
  /** The supports turned on with the plan; empty when none were, or for earlier plans. */
  readonly supports: readonly PlanSupport[];
  /**
   * Each student's whole percent on the standard when the plan was approved (null for a student
   * without one); null for plans approved before it was recorded.
   */
  readonly baseline: Readonly<Record<string, number | null>> | null;
  /** The assignment the teacher linked as the plan's follow-up check. */
  readonly followUpAssignmentId: AssignmentId | null;
  /** What the teacher recorded about whether the plan worked. */
  readonly outcome: SupportOutcome | null;
  readonly outcomeNote: string | null;
  readonly outcomeAt: Date | null;
}

/** The teacher's verdict on a plan. */
export const supportOutcomes = ['worked', 'partly', 'not_worked'] as const;
export type SupportOutcome = (typeof supportOutcomes)[number];

/** The plan as the teacher sent it from the form, before checking. */
export interface SupportPlanEdits {
  readonly goal: string;
  readonly strategy: string;
  readonly activities: readonly { readonly text: string; readonly minutes: number }[];
  readonly materials: readonly string[];
  readonly check: string;
  readonly reviewDate: string;
  /** Each suggested support with the students ticked for it. */
  readonly supports?: readonly { readonly support: string; readonly students: readonly string[] }[];
}

type FollowUpFields = 'followUpAssignmentId' | 'outcome' | 'outcomeNote' | 'outcomeAt';
export type SupportPlanFacts = Omit<
  SupportPlan,
  keyof SupportPlanContent | 'reviewDate' | 'supports' | FollowUpFields
>;

function checkActivities(
  rows: SupportPlanEdits['activities'],
): Result<SupportActivity[], ValidationError> {
  const filled = rows
    .map((row) => ({ text: row.text.trim(), minutes: row.minutes }))
    .filter((row) => row.text !== '');
  if (filled.length === 0) return invalid('activities', 'required');
  if (filled.length > maxSupportActivities) return invalid('activities', 'too_long');
  for (const row of filled) {
    if (row.text.length > maxActivityLength) return invalid('activities', 'too_long');
    if (!isWholeNumberIn(row.minutes, activityMinutesRange)) {
      return outOfRange('activities', activityMinutesRange);
    }
  }
  return ok(filled);
}

function checkMaterials(materials: readonly string[]): Result<SupportMaterial[], ValidationError> {
  if (!materials.every((m) => (supportMaterials as readonly string[]).includes(m))) {
    return invalid('materials', 'not_allowed');
  }
  if (new Set(materials).size !== materials.length) return invalid('materials', 'duplicate');
  return ok(materials as SupportMaterial[]);
}

/** Supports from the list, each once, for students in the group; one with nobody is left out. */
function checkSupports(
  rows: NonNullable<SupportPlanEdits['supports']>,
  facts: Pick<SupportPlanFacts, 'students' | 'level'>,
): Result<PlanSupport[], ValidationError> {
  const chosen = rows.filter((row) => row.students.length > 0);
  if (chosen.length > 0 && facts.level === 'demonstrated')
    return invalid('supports', 'not_allowed');
  if (chosen.length > maxSuggestedSupports) return invalid('supports', 'too_large');
  if (new Set(chosen.map((row) => row.support)).size !== chosen.length) {
    return invalid('supports', 'duplicate');
  }
  const supports: PlanSupport[] = [];
  for (const row of chosen) {
    const support = suggestableSupports.find((one) => one === row.support);
    const students = facts.students.filter((id) => row.students.includes(id));
    if (support === undefined || students.length !== new Set(row.students).size) {
      return invalid('supports', 'not_allowed');
    }
    supports.push({ support, students });
  }
  return ok(supports);
}

function checkReviewDate(value: string, today: LocalDate): Result<LocalDate, ValidationError> {
  const date = parseLocalDate('reviewDate', value);
  if (!date.ok) return date;
  const latest = addDays(today, maxReviewDaysAhead);
  if (compareDates(date.value, today) <= 0 || compareDates(date.value, latest) > 0) {
    return outOfRange('reviewDate', { min: 1, max: maxReviewDaysAhead });
  }
  return ok(date.value);
}

/** The approved plan, from the teacher's edits as checked; the group must have a student. */
export function createSupportPlan(
  facts: SupportPlanFacts,
  edits: SupportPlanEdits,
  today: LocalDate,
): Result<SupportPlan, ValidationError> {
  if (facts.students.length === 0) return invalid('students', 'required');
  const goal = requiredText('goal', edits.goal, maxShortTextLength);
  if (!goal.ok) return goal;
  const strategy = requiredText('strategy', edits.strategy, maxStrategyLength);
  if (!strategy.ok) return strategy;
  const activities = checkActivities(edits.activities);
  if (!activities.ok) return activities;
  const materials = checkMaterials(edits.materials);
  if (!materials.ok) return materials;
  const check = requiredText('check', edits.check, maxCheckLength);
  if (!check.ok) return check;
  const reviewDate = checkReviewDate(edits.reviewDate, today);
  if (!reviewDate.ok) return reviewDate;
  const supports = checkSupports(edits.supports ?? [], facts);
  if (!supports.ok) return supports;
  return ok({
    ...facts,
    goal: goal.value,
    strategy: strategy.value,
    activities: activities.value,
    materials: materials.value,
    check: check.value,
    reviewDate: reviewDate.value,
    supports: supports.value,
    followUpAssignmentId: null,
    outcome: null,
    outcomeNote: null,
    outcomeAt: null,
  });
}

/** The lowest and highest percent in a group; null when nobody has one. */
export function groupScoreRange(
  members: readonly { readonly percent: number | null }[],
): { readonly low: number; readonly high: number } | null {
  const percents = members.flatMap((m) => (m.percent === null ? [] : [m.percent]));
  if (percents.length === 0) return null;
  return { low: Math.min(...percents), high: Math.max(...percents) };
}

export interface MissedQuestion {
  readonly assignmentId: AssignmentId;
  readonly questionId: QuestionId;
  /** Whole percent of the question's points the group lost. */
  readonly lostPercent: number;
}

/**
 * The questions on a standard that a group lost the most points on, from submissions the
 * teacher confirmed. Counts only: which students missed what is never part of the answer.
 */
export function missedQuestions(input: {
  readonly assignments: readonly SkillAssignment[];
  readonly submissions: readonly (SkillSubmission & { readonly studentId: StudentId })[];
  readonly code: string;
  readonly students: readonly StudentId[];
  readonly limit: number;
}): MissedQuestion[] {
  const group = new Set(input.students);
  const counted = input.submissions.filter(
    (s) => s.status === 'confirmed' && group.has(s.studentId),
  );
  const rows = input.assignments.flatMap((assignment) =>
    assignment.questions
      .filter((q) => q.standards.includes(input.code) && q.points > 0)
      .flatMap((question) => {
        const scores = counted.flatMap((s) => {
          const score =
            s.assignmentId === assignment.id ? s.questionScores[question.id] : undefined;
          return score === undefined ? [] : [score.score];
        });
        if (scores.length === 0) return [];
        const possible = scores.length * question.points;
        const lost = possible - scores.reduce((sum, score) => sum + score, 0);
        const lostPercent = Math.round((lost / possible) * 100);
        return lostPercent > 0
          ? [{ assignmentId: assignment.id, questionId: question.id, lostPercent }]
          : [];
      }),
  );
  return rows.sort((a, b) => b.lostPercent - a.lostPercent).slice(0, input.limit);
}
