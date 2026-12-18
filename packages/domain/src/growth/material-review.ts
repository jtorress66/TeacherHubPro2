import type { LessonPlan } from '../lesson-plans/lesson-plan.ts';
import type { LessonPlanId, MaterialReviewId, SchoolId, UserId } from '../shared/ids.ts';
import type { Language } from '../shared/language.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, type ValidationError } from '../shared/validation.ts';

/** The fixed checklist every lesson plan is reviewed against, in this order. */
export const reviewCriteria = [
  'objective',
  'standards',
  'checks',
  'differentiation',
  'access',
  'engagement',
] as const;
export type ReviewCriterion = (typeof reviewCriteria)[number];

export const reviewRatings = ['strong', 'improve'] as const;
export type ReviewRating = (typeof reviewRatings)[number];

export const reviewLimits = { summary: 400, note: 300, suggestion: 300 } as const;

export interface MaterialReviewItem {
  readonly criterion: ReviewCriterion;
  readonly rating: ReviewRating;
  readonly note: string;
  /** One concrete change; always given when the item could improve. */
  readonly suggestion: string | null;
}

/** The AI's review: a short summary and one item per checklist criterion. */
export interface ReviewContent {
  readonly summary: string;
  readonly items: readonly MaterialReviewItem[];
}

/** A review of one of the teacher's lesson plans: advice only, private to the teacher. */
export interface MaterialReview {
  readonly id: MaterialReviewId;
  readonly schoolId: SchoolId;
  readonly ownerId: UserId;
  readonly lessonPlanId: LessonPlanId;
  /** The plan's title when it was reviewed, so the review still reads after a rename. */
  readonly planTitle: string;
  readonly language: Language;
  readonly content: ReviewContent;
  readonly createdAt: Date;
}

const text = (
  field: string,
  value: unknown,
  maxLength: number,
): Result<string, ValidationError> => {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (trimmed === '') return invalid(field, 'required');
  if (trimmed.length > maxLength) return invalid(field, 'too_long');
  return ok(trimmed);
};

/** Checks a review: a summary, and every criterion once, in the checklist's order. */
export function checkReviewContent(content: ReviewContent): Result<ReviewContent, ValidationError> {
  const summary = text('summary', content.summary, reviewLimits.summary);
  if (!summary.ok) return summary;
  if (content.items.length !== reviewCriteria.length) return invalid('items', 'out_of_range');
  const items: MaterialReviewItem[] = [];
  for (const [i, criterion] of reviewCriteria.entries()) {
    const item = content.items[i];
    if (item?.criterion !== criterion) return invalid('items', 'invalid_order');
    if (!(reviewRatings as readonly string[]).includes(item.rating)) {
      return invalid('items', 'invalid_format');
    }
    const note = text('items', item.note, reviewLimits.note);
    if (!note.ok) return note;
    const raw = typeof item.suggestion === 'string' ? item.suggestion.trim() : '';
    if (raw.length > reviewLimits.suggestion) return invalid('items', 'too_long');
    if (item.rating === 'improve' && raw === '') return invalid('items', 'required');
    items.push({ criterion, rating: item.rating, note: note.value, suggestion: raw || null });
  }
  return ok({ summary: summary.value, items });
}

export function newMaterialReview(
  facts: Omit<MaterialReview, 'content'>,
  content: ReviewContent,
): Result<MaterialReview, ValidationError> {
  const checked = checkReviewContent(content);
  if (!checked.ok) return checked;
  return ok({ ...facts, content: checked.value });
}

/**
 * What the reviewer reads of a plan: its teaching content only. The teacher's name on a weekly
 * plan is left out; dates are not needed.
 */
export type PlanOutline =
  | {
      readonly kind: 'weekly';
      readonly unit: string | null;
      readonly story: string | null;
      readonly weeks: readonly {
        readonly objective: string | null;
        readonly skills: readonly string[];
        readonly standards: readonly string[];
        readonly expectations: string | null;
        readonly days: readonly {
          readonly theme: string | null;
          readonly dok: readonly number[];
          readonly activities: readonly { readonly type: string; readonly notes: string | null }[];
          readonly materials: readonly string[];
          readonly notes: string | null;
        }[];
      }[];
    }
  | {
      readonly kind: 'conversational_english';
      readonly subject: string | null;
      readonly topic: string | null;
      readonly learningObjectives: string | null;
      readonly materials: string | null;
      readonly hook: string | null;
      readonly learningGoal: string | null;
      readonly closure: string | null;
      readonly notes: string | null;
    };

export function planOutline(plan: Pick<LessonPlan, 'body'>): PlanOutline {
  const { body } = plan;
  if (body.kind === 'conversational_english') {
    return {
      kind: body.kind,
      subject: body.subject,
      topic: body.topic,
      learningObjectives: body.learningObjectives,
      materials: body.materials,
      hook: body.hook,
      learningGoal: body.learningGoal,
      closure: body.closure,
      notes: body.notes,
    };
  }
  return {
    kind: body.kind,
    unit: body.unit,
    story: body.story,
    weeks: body.weeks.map((week) => ({
      objective: week.objective,
      skills: week.skills,
      standards: [...week.standards, ...Object.values(week.domainStandards).flat()],
      expectations: week.expectations,
      days: week.days.map((day) => ({
        theme: day.theme,
        dok: day.dok,
        activities: day.activities.map((a) => ({ type: a.type, notes: a.notes })),
        materials: day.materials,
        notes: day.notes,
      })),
    })),
  };
}

/** The outline's own words: blank when the teacher wrote nothing a reviewer could read. */
export function outlineWords(outline: PlanOutline): string {
  if (outline.kind === 'conversational_english') {
    return [
      outline.subject,
      outline.topic,
      outline.learningObjectives,
      outline.materials,
      outline.hook,
      outline.learningGoal,
      outline.closure,
      outline.notes,
    ]
      .filter((v): v is string => typeof v === 'string')
      .join(' ')
      .trim();
  }
  return [
    outline.unit,
    outline.story,
    ...outline.weeks.flatMap((w) => [
      w.objective,
      w.expectations,
      ...w.skills,
      ...w.days.flatMap((d) => [
        d.theme,
        d.notes,
        ...d.materials,
        ...d.activities.map((a) => a.notes),
      ]),
    ]),
  ]
    .filter((v): v is string => typeof v === 'string')
    .join(' ')
    .trim();
}

/** The outline with every free-text field passed through `clean` (to take names out). */
export function mapOutlineText(outline: PlanOutline, clean: (text: string) => string): PlanOutline {
  const c = (v: string | null) => (v === null ? null : clean(v));
  if (outline.kind === 'conversational_english') {
    return {
      ...outline,
      subject: c(outline.subject),
      topic: c(outline.topic),
      learningObjectives: c(outline.learningObjectives),
      materials: c(outline.materials),
      hook: c(outline.hook),
      learningGoal: c(outline.learningGoal),
      closure: c(outline.closure),
      notes: c(outline.notes),
    };
  }
  return {
    ...outline,
    unit: c(outline.unit),
    story: c(outline.story),
    weeks: outline.weeks.map((w) => ({
      ...w,
      objective: c(w.objective),
      expectations: c(w.expectations),
      skills: w.skills.map(clean),
      days: w.days.map((d) => ({
        ...d,
        theme: c(d.theme),
        notes: c(d.notes),
        activities: d.activities.map((a) => ({ type: a.type, notes: c(a.notes) })),
      })),
    })),
  };
}
