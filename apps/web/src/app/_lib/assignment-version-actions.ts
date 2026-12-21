'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { AssignmentId, AssignmentVersionId, ClassId, JobId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { parseAdaptationForm } from '../../server/adaptation-form.ts';
import { formErrors, rejectedForm } from '../../server/error-messages.ts';
import { requireUser } from './auth.ts';
import type { LiveFormState } from './live-actions.ts';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

const localeOf = (data: FormData): Locale => {
  const raw = data.get('locale');
  return isLocale(raw) ? raw : 'en';
};

const assignmentPage = (locale: Locale, classId: string, assignmentId: string) =>
  `/${locale}/app/classes/${classId}/assignments/${assignmentId}`;

/** Asks the AI for a version written for the ticked areas; opens the page that waits for it. */
export async function requestAdaptationAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId');
  const assignmentId = text(data, 'assignmentId');
  const areas = data.getAll('supports').filter((value) => typeof value === 'string');
  if (areas.length === 0) {
    return { errors: { form: createTranslator(locale)('skills.versionsPickArea') } };
  }
  const job = await getAppContainer().requestAdaptation.execute({
    actor: user,
    classId: classId as ClassId,
    assignmentId: assignmentId as AssignmentId,
    areas,
  });
  if (!job.ok) {
    const errors = formErrors(job.error, locale);
    return { errors: { form: Object.values(errors)[0] ?? '' } };
  }
  redirect(`${assignmentPage(locale, classId, assignmentId)}/versions/${job.value.id}`);
}

/** Saves the version the teacher checked, for the students they chose (logged as an approval). */
export async function approveAdaptationAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId');
  const assignmentId = text(data, 'assignmentId');
  const { text: wording, studentIds } = parseAdaptationForm(data);
  const saved = await getAppContainer().approveAdaptation.execute({
    actor: user,
    jobId: text(data, 'jobId') as JobId,
    text: wording,
    studentIds,
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  const page = assignmentPage(locale, classId, assignmentId);
  revalidatePath(page);
  redirect(`${page}?versions=saved#versions-heading`);
}

/** Removes a version; its students see the original again. */
export async function deleteVersionAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId');
  const assignmentId = text(data, 'assignmentId');
  await getAppContainer().deleteAssignmentVersion.execute({
    actor: user,
    classId: classId as ClassId,
    assignmentId: assignmentId as AssignmentId,
    versionId: text(data, 'versionId') as AssignmentVersionId,
  });
  const page = assignmentPage(locale, classId, assignmentId);
  revalidatePath(page);
  redirect(`${page}?versions=deleted#versions-heading`);
}
