import {
  coachingStatuses,
  goalStatuses,
  growthFoci,
  ideaStates,
  languages,
  reviewCriteria,
  reviewRatings,
  type Coaching,
  type GrowthGoal,
  type GrowthGoalId,
  type LessonPlanId,
  type MaterialReview,
  type MaterialReviewId,
  type Reflection,
  type ReflectionId,
  type ReviewContent,
  type SchoolId,
  type UserId,
} from '@thp/domain';
import type { GrowthGoalsTable, MaterialReviewsTable, ReflectionsTable } from '../schema.ts';
import { localDate, oneOf, readJson, toJson, type TimedRowMapper } from './columns.ts';

const fail = (column: string): Error => new Error(`Unexpected value in ${column}`);

const record = (value: unknown, column: string): Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw fail(column);
  return value as Record<string, unknown>;
};

const list = (value: unknown, column: string): unknown[] => {
  if (!Array.isArray(value)) throw fail(column);
  return value;
};

const text = (value: unknown, column: string): string => {
  if (typeof value !== 'string') throw fail(column);
  return value;
};

export const growthGoalMapper: TimedRowMapper<GrowthGoal, GrowthGoalsTable> = {
  toRow: (goal) => ({
    id: goal.id,
    school_id: goal.schoolId,
    owner_id: goal.ownerId,
    title: goal.title,
    focus: goal.focus,
    target_date: goal.targetDate,
    status: goal.status,
    created_at: goal.createdAt,
    updated_at: goal.updatedAt,
  }),
  fromRow: (row) => ({
    id: row.id as GrowthGoalId,
    schoolId: row.school_id as SchoolId,
    ownerId: row.owner_id as UserId,
    title: row.title,
    focus: oneOf(growthFoci, row.focus, 'growth_goals.focus'),
    targetDate:
      row.target_date === null ? null : localDate(row.target_date, 'growth_goals.target_date'),
    status: oneOf(goalStatuses, row.status, 'growth_goals.status'),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }),
};

function coachingOf(value: unknown): Coaching {
  const column = 'reflections.coaching';
  const row = record(value, column);
  return {
    strengths: list(row.strengths, column).map((s) => text(s, column)),
    strategies: list(row.strategies, column).map((s) => {
      const strategy = record(s, column);
      return { name: text(strategy.name, column), how: text(strategy.how, column) };
    }),
    nextStep: text(row.nextStep, column),
  };
}

export const reflectionMapper: TimedRowMapper<Reflection, ReflectionsTable> = {
  toRow: (r) => ({
    id: r.id,
    school_id: r.schoolId,
    owner_id: r.ownerId,
    lesson_plan_id: r.lessonPlanId,
    goal_id: r.goalId,
    went_well: r.answers.wentWell,
    didnt: r.answers.didnt,
    try_next: r.answers.tryNext,
    language: r.language,
    coaching_status: r.coachingStatus,
    coaching: r.coaching === null ? null : toJson(r.coaching),
    ideas: toJson(r.ideas),
    created_at: r.createdAt,
    updated_at: r.updatedAt,
  }),
  fromRow: (row) => ({
    id: row.id as ReflectionId,
    schoolId: row.school_id as SchoolId,
    ownerId: row.owner_id as UserId,
    lessonPlanId: row.lesson_plan_id as LessonPlanId | null,
    goalId: row.goal_id as GrowthGoalId | null,
    answers: { wentWell: row.went_well, didnt: row.didnt, tryNext: row.try_next },
    language: oneOf(languages, row.language, 'reflections.language'),
    coachingStatus: oneOf(coachingStatuses, row.coaching_status, 'reflections.coaching_status'),
    coaching: row.coaching === null ? null : coachingOf(readJson(row.coaching)),
    ideas: list(readJson(row.ideas), 'reflections.ideas').map((idea) =>
      oneOf(ideaStates, idea, 'reflections.ideas'),
    ),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }),
};

function reviewOf(value: unknown): ReviewContent {
  const column = 'material_reviews.content';
  const row = record(value, column);
  return {
    summary: text(row.summary, column),
    items: list(row.items, column).map((i) => {
      const item = record(i, column);
      return {
        criterion: oneOf(reviewCriteria, item.criterion, column),
        rating: oneOf(reviewRatings, item.rating, column),
        note: text(item.note, column),
        suggestion: item.suggestion === null ? null : text(item.suggestion, column),
      };
    }),
  };
}

export const materialReviewMapper: TimedRowMapper<MaterialReview, MaterialReviewsTable> = {
  toRow: (r) => ({
    id: r.id,
    school_id: r.schoolId,
    owner_id: r.ownerId,
    lesson_plan_id: r.lessonPlanId,
    plan_title: r.planTitle,
    language: r.language,
    content: toJson(r.content),
    created_at: r.createdAt,
  }),
  fromRow: (row) => ({
    id: row.id as MaterialReviewId,
    schoolId: row.school_id as SchoolId,
    ownerId: row.owner_id as UserId,
    lessonPlanId: row.lesson_plan_id as LessonPlanId,
    planTitle: row.plan_title,
    language: oneOf(languages, row.language, 'material_reviews.language'),
    content: reviewOf(readJson(row.content)),
    createdAt: row.created_at,
  }),
};
