'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ClassId, ProjectId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import type { SubmittedValues } from '../../server/form-values.ts';
import { assignForm, projectContentForm, projectRequestForm } from '../../server/project-form.ts';
import { requireUser } from './auth.ts';

export interface ProjectFormState {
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

const listPage = (locale: Locale, classId: string) => `/${locale}/app/classes/${classId}/projects`;

/** Asks the AI for a project; opens the class's projects page, which waits for it. */
export async function requestProjectAction(
  _state: ProjectFormState,
  data: FormData,
): Promise<ProjectFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId') as ClassId;
  const request = projectRequestForm(data);
  const job = await getAppContainer().requestProject.execute({
    actor: user,
    classId,
    ...request,
    angle: request.angle.trim() === '' ? null : request.angle,
  });
  if (!job.ok) return rejectedForm(job.error, locale, data);
  redirect(`${listPage(locale, classId)}?job=${job.value.id}`);
}

const projectRef = async (data: FormData) => {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId');
  const projectId = text(data, 'projectId') as ProjectId;
  return {
    locale,
    ref: { actor: user, projectId },
    classId,
    page: `${listPage(locale, classId)}/${projectId}`,
  };
};

/** Saves the teacher's edits to the draft. */
export async function saveProjectAction(
  _state: ProjectFormState,
  data: FormData,
): Promise<ProjectFormState> {
  const { locale, ref, page } = await projectRef(data);
  const saved = await getAppContainer().updateProject.execute({
    ...ref,
    content: projectContentForm(data),
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  revalidatePath(page);
  redirect(`${page}?done=saved`);
}

/** Approves the saved draft: it becomes an assignment the class sees. */
export async function assignProjectAction(
  _state: ProjectFormState,
  data: FormData,
): Promise<ProjectFormState> {
  const { locale, ref, page } = await projectRef(data);
  const t = createTranslator(locale);
  const { saveRubric, ...form } = assignForm(data);
  const assigned = await getAppContainer().assignProject.execute({
    ...ref,
    ...form,
    saveRubric: saveRubric
      ? {
          levels: [
            t('skills.projectLevel_4'),
            t('skills.projectLevel_3'),
            t('skills.projectLevel_2'),
            t('skills.projectLevel_1'),
          ],
        }
      : null,
  });
  if (!assigned.ok) return rejectedForm(assigned.error, locale, data);
  revalidatePath(page);
  redirect(`${page}?done=assigned`);
}

/** Deletes a draft the teacher no longer wants. */
export async function deleteProjectAction(
  _state: ProjectFormState,
  data: FormData,
): Promise<ProjectFormState> {
  const { locale, ref, classId } = await projectRef(data);
  const deleted = await getAppContainer().deleteProject.execute(ref);
  if (!deleted.ok) return rejectedForm(deleted.error, locale, data);
  revalidatePath(listPage(locale, classId));
  redirect(`${listPage(locale, classId)}?done=deleted`);
}
