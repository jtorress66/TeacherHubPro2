'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isSupportLevel, type AssignmentId, type ClassId, type SupportPlanId } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { supportPlanEdits } from '../../server/support-plan-form.ts';
import { requireUser } from './auth.ts';
import type { LiveFormState } from './live-actions.ts';
import { teacherTimeZone } from './time-zone.ts';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

/** The skill group a form names: its class, standard and level (an unknown level finds no one). */
function groupOf(data: FormData) {
  const level = text(data, 'level');
  return {
    classId: text(data, 'classId') as ClassId,
    standard: text(data, 'standard'),
    level: isSupportLevel(level) ? level : ('reteach' as const),
    known: isSupportLevel(level),
  };
}

/** Asks the AI for a support plan for one group; opens the page that waits for its draft. */
export async function draftSupportPlanAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const raw = data.get('locale');
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const { user } = await requireUser(locale);
  const { known, ...group } = groupOf(data);
  const job = known
    ? await getAppContainer().requestSupportPlan.execute({ actor: user, ...group })
    : ({ ok: false, error: { code: 'empty_group' } } as const);
  if (!job.ok) return rejectedForm(job.error, locale, data);
  redirect(`/${locale}/app/classes/${group.classId}/skills/plans/${job.value.id}`);
}

/** Saves the plan as the teacher edited it (logged as an approval), then shows the class's skills. */
export async function approveSupportPlanAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const raw = data.get('locale');
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const { user } = await requireUser(locale);
  const { known, ...group } = groupOf(data);
  const plan = known
    ? await getAppContainer().approveSupportPlan.execute({
        actor: user,
        ...group,
        timeZone: await teacherTimeZone(),
        edits: supportPlanEdits(data),
      })
    : ({ ok: false, error: { code: 'empty_group' } } as const);
  if (!plan.ok) return rejectedForm(plan.error, locale, data);
  const page = `/${locale}/app/classes/${group.classId}/skills`;
  revalidatePath(page);
  redirect(`${page}?plan=saved#plan-${plan.value.id}`);
}

/** Links the assignment that checks whether a plan worked (an empty choice unlinks it). */
export async function linkFollowUpAction(data: FormData): Promise<void> {
  const raw = data.get('locale');
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId') as ClassId;
  const planId = text(data, 'planId') as SupportPlanId;
  const chosen = text(data, 'assignmentId');
  await getAppContainer().linkFollowUpCheck.execute({
    actor: user,
    classId,
    planId,
    assignmentId: chosen === '' ? null : (chosen as AssignmentId),
  });
  const page = `/${locale}/app/classes/${classId}/skills`;
  revalidatePath(page);
  redirect(`${page}#plan-${planId}`);
}

/** Saves the teacher's verdict on a plan; a refused form comes back with what they sent. */
export async function recordOutcomeAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const raw = data.get('locale');
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId') as ClassId;
  const planId = text(data, 'planId') as SupportPlanId;
  const plan = await getAppContainer().recordSupportOutcome.execute({
    actor: user,
    classId,
    planId,
    outcome: text(data, 'outcome'),
    note: text(data, 'note'),
  });
  if (!plan.ok) return rejectedForm(plan.error, locale, data);
  const page = `/${locale}/app/classes/${classId}/skills`;
  revalidatePath(page);
  redirect(`${page}#plan-${planId}`);
}
