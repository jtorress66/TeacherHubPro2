'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { AssignmentId, ClassId } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { nextStandards, questionTags } from '../../server/assignment-standards-form.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { requireUser } from './auth.ts';
import type { LiveFormState } from './live-actions.ts';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

/** Adds or removes an assignment's standards, then shows the page again with the outcome. */
export async function saveAssignmentStandardsAction(data: FormData): Promise<void> {
  const raw = data.get('locale');
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId');
  const assignmentId = text(data, 'assignmentId');
  const result = await getAppContainer().setAssignmentStandards.execute({
    actor: user,
    classId: classId as ClassId,
    assignmentId: assignmentId as AssignmentId,
    standards: nextStandards(data),
  });
  const page = `/${locale}/app/classes/${classId}/assignments/${assignmentId}`;
  revalidatePath(page);
  const outcome = result.ok ? 'standards=saved' : `standardsError=${result.error.code}`;
  redirect(`${page}?${outcome}#standards-heading`);
}

/** Saves the standards each question tests, then shows the questions page with the outcome. */
export async function saveQuestionTagsAction(data: FormData): Promise<void> {
  const raw = data.get('locale');
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId');
  const assignmentId = text(data, 'assignmentId');
  const result = await getAppContainer().tagQuestionStandards.execute({
    actor: user,
    classId: classId as ClassId,
    assignmentId: assignmentId as AssignmentId,
    tags: questionTags(data),
  });
  const page = `/${locale}/app/classes/${classId}/assignments/${assignmentId}`;
  revalidatePath(page);
  revalidatePath(`${page}/questions`);
  const outcome = result.ok ? 'tags=saved' : `tagsError=${result.error.code}`;
  redirect(`${page}/questions?${outcome}#question-standards-heading`);
}

/** Asks the AI to suggest each question's standards; opens the page that waits for its draft. */
export async function suggestStandardsAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const raw = data.get('locale');
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId');
  const assignmentId = text(data, 'assignmentId');
  const job = await getAppContainer().requestStandardSuggestions.execute({
    actor: user,
    classId: classId as ClassId,
    assignmentId: assignmentId as AssignmentId,
  });
  if (!job.ok) return rejectedForm(job.error, locale, data);
  redirect(
    `/${locale}/app/classes/${classId}/assignments/${assignmentId}/standards/${job.value.id}`,
  );
}

/** Saves the standards the teacher approved from the AI's draft (logged as an approval). */
export async function approveStandardsAction(data: FormData): Promise<void> {
  const raw = data.get('locale');
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId');
  const assignmentId = text(data, 'assignmentId');
  const result = await getAppContainer().approveStandardSuggestions.execute({
    actor: user,
    classId: classId as ClassId,
    assignmentId: assignmentId as AssignmentId,
    tags: questionTags(data),
  });
  const page = `/${locale}/app/classes/${classId}/assignments/${assignmentId}`;
  revalidatePath(page);
  revalidatePath(`${page}/questions`);
  const outcome = result.ok ? 'tags=saved' : `tagsError=${result.error.code}`;
  redirect(`${page}/questions?${outcome}#question-standards-heading`);
}
