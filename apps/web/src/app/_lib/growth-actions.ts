'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  isGoalStatus,
  isIdeaState,
  type GrowthGoalId,
  type MaterialReviewId,
  type ReflectionId,
} from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import type { SubmittedValues } from '../../server/form-values.ts';
import { requireUser } from './auth.ts';

export interface GrowthFormState {
  /** What the teacher sent, when it was refused, so the form shows it again. */
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
}

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

const localeOf = (data: FormData): Locale => {
  const raw = data.get('locale');
  return isLocale(raw) ? raw : 'en';
};

const growthPage = (locale: Locale) => `/${locale}/app/growth`;

/** The signed-in teacher, the page's language and where to go back to. */
async function caller(data: FormData) {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  return { locale, actor: user, page: growthPage(locale) };
}

function done(page: string, what: string, anchor = ''): never {
  revalidatePath(page);
  redirect(`${page}?done=${what}${anchor}`);
}

/** Sets a new goal: the teacher's own, or an idea from their classes. */
export async function createGoalAction(
  _state: GrowthFormState,
  data: FormData,
): Promise<GrowthFormState> {
  const { locale, actor, page } = await caller(data);
  const goal = await getAppContainer().createGoal.execute({
    actor,
    input: {
      title: text(data, 'title'),
      focus: text(data, 'focus'),
      targetDate: text(data, 'targetDate'),
    },
  });
  if (!goal.ok) return rejectedForm(goal.error, locale, data);
  done(page, 'goal', '#growth-goals');
}

/** Marks a goal achieved, set aside or active again. */
export async function setGoalStatusAction(
  _state: GrowthFormState,
  data: FormData,
): Promise<GrowthFormState> {
  const { locale, actor, page } = await caller(data);
  const status = text(data, 'status');
  if (!isGoalStatus(status)) {
    return rejectedForm({ field: 'status', code: 'required' }, locale, data);
  }
  const changed = await getAppContainer().setGoalStatus.execute({
    actor,
    goalId: text(data, 'goalId') as GrowthGoalId,
    status,
  });
  if (!changed.ok) return rejectedForm(changed.error, locale, data);
  done(page, 'goal', '#growth-goals');
}

export async function deleteGoalAction(
  _state: GrowthFormState,
  data: FormData,
): Promise<GrowthFormState> {
  const { locale, actor, page } = await caller(data);
  const deleted = await getAppContainer().deleteGoal.execute({
    actor,
    goalId: text(data, 'goalId') as GrowthGoalId,
  });
  if (!deleted.ok) return rejectedForm(deleted.error, locale, data);
  done(page, 'deleted');
}

/** Saves a reflection and asks the coach; the page waits for the coaching. */
export async function writeReflectionAction(
  _state: GrowthFormState,
  data: FormData,
): Promise<GrowthFormState> {
  const { locale, actor, page } = await caller(data);
  const app = getAppContainer();
  const written = await app.writeReflection.execute({
    actor,
    answers: {
      wentWell: text(data, 'wentWell'),
      didnt: text(data, 'didnt'),
      tryNext: text(data, 'tryNext'),
    },
    lessonPlanId: text(data, 'lessonPlanId'),
    goalId: text(data, 'goalId'),
  });
  if (!written.ok) return rejectedForm(written.error, locale, data);
  revalidatePath(page);
  redirect(`${page}?job=${written.value.job.id}#growth-wait`);
}

/** Asks the coach again after it could not answer. */
export async function retryCoachingAction(
  _state: GrowthFormState,
  data: FormData,
): Promise<GrowthFormState> {
  const { locale, actor, page } = await caller(data);
  const retried = await getAppContainer().retryCoaching.execute({
    actor,
    reflectionId: text(data, 'reflectionId') as ReflectionId,
  });
  if (!retried.ok) return rejectedForm(retried.error, locale, data);
  revalidatePath(page);
  redirect(`${page}?job=${retried.value.job.id}#growth-wait`);
}

/** Saves a coach's strategy to Try next, marks it tried, or takes it off. */
export async function setIdeaAction(
  _state: GrowthFormState,
  data: FormData,
): Promise<GrowthFormState> {
  const { locale, actor, page } = await caller(data);
  const state = text(data, 'state');
  if (!isIdeaState(state)) return rejectedForm({ field: 'idea', code: 'required' }, locale, data);
  const changed = await getAppContainer().setIdea.execute({
    actor,
    reflectionId: text(data, 'reflectionId') as ReflectionId,
    index: Number(text(data, 'index')),
    state,
  });
  if (!changed.ok) return rejectedForm(changed.error, locale, data);
  revalidatePath(page);
  redirect(`${page}#growth-try-next`);
}

export async function deleteReflectionAction(
  _state: GrowthFormState,
  data: FormData,
): Promise<GrowthFormState> {
  const { locale, actor, page } = await caller(data);
  const deleted = await getAppContainer().deleteReflection.execute({
    actor,
    reflectionId: text(data, 'reflectionId') as ReflectionId,
  });
  if (!deleted.ok) return rejectedForm(deleted.error, locale, data);
  done(page, 'deleted');
}

/** Asks the coach to review one of the teacher's plans; the page waits for the review. */
export async function requestReviewAction(
  _state: GrowthFormState,
  data: FormData,
): Promise<GrowthFormState> {
  const { locale, actor, page } = await caller(data);
  const job = await getAppContainer().requestMaterialReview.execute({
    actor,
    lessonPlanId: text(data, 'lessonPlanId'),
  });
  if (!job.ok) return rejectedForm(job.error, locale, data);
  revalidatePath(page);
  redirect(`${page}?job=${job.value.id}#growth-wait`);
}

export async function deleteReviewAction(
  _state: GrowthFormState,
  data: FormData,
): Promise<GrowthFormState> {
  const { locale, actor, page } = await caller(data);
  const deleted = await getAppContainer().deleteMaterialReview.execute({
    actor,
    reviewId: text(data, 'reviewId') as MaterialReviewId,
  });
  if (!deleted.ok) return rejectedForm(deleted.error, locale, data);
  done(page, 'deleted');
}
