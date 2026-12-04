import { businessTimeZone } from '../business/business.ts';
import { addDays, instantIn, localDateIn } from '../shared/local-date.ts';
import { isLanguage, type Language } from '../shared/language.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, outOfRange, type ValidationError } from '../shared/validation.ts';
import { parseWeekdays, weekdays, type Weekday } from '../shared/weekday.ts';
import { blogAiEstimateMicros } from './blog-ai.ts';
import type { BlogKind, BlogPost } from './blog.ts';

// The blog's content plan: on which days posts go out, and the assistant that keeps one week of
// drafts ready for a super admin to read. The assistant only drafts; a super admin approves each
// post, which then goes out in the next free slot.

export interface BlogPlan {
  /** Whether the assistant drafts posts by itself. Scheduling works either way. */
  readonly enabled: boolean;
  /** Publishing days; also how many posts a week the assistant keeps ready. */
  readonly days: readonly Weekday[];
  /** The same for free resources; none means the assistant writes no resources. */
  readonly resourceDays: readonly Weekday[];
  /** The hour posts go out, in Puerto Rico time. */
  readonly hour: number;
  /** The language the assistant writes in. */
  readonly language: Language;
  /** The languages it translates each draft into. */
  readonly translateTo: readonly Language[];
}

export const defaultBlogPlan: BlogPlan = {
  enabled: false,
  days: ['Mon', 'Tue', 'Thu', 'Fri'],
  resourceDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  hour: 7,
  language: 'en',
  translateTo: ['es'],
};

/** A plan as sent from a form: the hour as text, the writing language left out of translations. */
export function validateBlogPlan(input: {
  readonly enabled: boolean;
  readonly days: readonly string[];
  readonly resourceDays: readonly string[];
  readonly hour: string;
  readonly language: string;
  readonly translateTo: readonly string[];
}): Result<BlogPlan, ValidationError> {
  const days = parseWeekdays('days', input.days);
  if (!days.ok) return days;
  const resourceDays =
    input.resourceDays.length === 0 ? ok([]) : parseWeekdays('resourceDays', input.resourceDays);
  if (!resourceDays.ok) return resourceDays;
  const hour = Number(input.hour);
  if (input.hour.trim() === '' || !Number.isInteger(hour) || hour < 0 || hour > 23) {
    return outOfRange('hour', { min: 0, max: 23 });
  }
  if (!isLanguage(input.language)) return invalid('language', 'not_allowed');
  if (!input.translateTo.every(isLanguage)) return invalid('translateTo', 'not_allowed');
  const language = input.language;
  const translateTo = [...new Set(input.translateTo)].filter((l) => l !== language);
  return ok({
    enabled: input.enabled,
    days: days.value,
    resourceDays: resourceDays.value,
    hour,
    language,
    translateTo,
  });
}

/** The day of the week of a calendar date (getUTCDay counts from Sunday). */
const weekdayOf = (date: string): Weekday =>
  weekdays[(new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7] ?? 'Mon';

/** The plan's days for each kind of post; also how many of it the assistant keeps ready. */
const daysOf: Readonly<Record<BlogKind, (plan: BlogPlan) => readonly Weekday[]>> = {
  article: (plan) => plan.days,
  resource: (plan) => plan.resourceDays,
};

/** The days a kind of post goes out on; one without days of its own uses the post days. */
const publishingDays = (plan: BlogPlan, kind: BlogKind): readonly Weekday[] => {
  const own = daysOf[kind](plan);
  return own.length > 0 ? own : plan.days;
};

/** The first publishing slot after now for this kind that no other post of it has. */
export function nextPublishSlot(
  plan: BlogPlan,
  kind: BlogKind,
  now: Date,
  taken: readonly Date[],
  timeZone: string = businessTimeZone,
): Date {
  const busy = new Set(taken.map((date) => date.getTime()));
  const today = localDateIn(now, timeZone);
  // A year is far more than enough: each week has at least one publishing day.
  for (let offset = 0; offset < 370 + taken.length * 7; offset++) {
    const day = addDays(today, offset);
    if (!publishingDays(plan, kind).includes(weekdayOf(day))) continue;
    const slot = instantIn(day, plan.hour, 0, timeZone);
    if (slot > now && !busy.has(slot.getTime())) return slot;
  }
  throw new Error('no publishing slot found');
}

const isPublished = (post: BlogPost): boolean =>
  post.translations.some((t) => t.status === 'published');

/** An assistant's draft no one has approved yet. */
export const isWaitingForReview = (post: BlogPost): boolean =>
  post.origin === 'assistant' && post.scheduledFor === null && !isPublished(post);

/** Drafts of this kind waiting for review plus those scheduled to go out. */
export const blogPostsAhead = (posts: readonly BlogPost[], now: Date, kind: BlogKind): number =>
  posts.filter(
    (post) =>
      post.kind === kind &&
      (isWaitingForReview(post) || (post.scheduledFor !== null && post.scheduledFor > now)),
  ).length;

/** How many drafts of a kind make one week ready; none while the plan is off. */
export const postsToDraft = (plan: BlogPlan, kind: BlogKind, ahead: number): number =>
  plan.enabled ? Math.max(0, daysOf[kind](plan).length - ahead) : 0;

/** The most an automatic post costs: topic ideas, the draft and each translation. */
export const aiEstimateForAutoPost = (plan: BlogPlan): number =>
  blogAiEstimateMicros({ kind: 'topics' }) +
  blogAiEstimateMicros({ kind: 'draft' }) +
  (plan.translateTo.length === 0
    ? 0
    : blogAiEstimateMicros({ kind: 'translate', languages: plan.translateTo.length }));
