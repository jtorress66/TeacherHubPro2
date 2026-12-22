'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ClassId, ObservationId, StudentId } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { observationInput } from '../../server/observation-form.ts';
import { requireUser } from './auth.ts';
import type { LiveFormState } from './live-actions.ts';
import { teacherTimeZone } from './time-zone.ts';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

/** The student a form is about, with the signed-in teacher. */
async function refOf(data: FormData) {
  const raw = data.get('locale');
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId') as ClassId;
  const studentId = text(data, 'studentId') as StudentId;
  return {
    locale,
    path: `/${locale}/app/classes/${classId}/students/${studentId}`,
    ref: { actor: user, classId, studentId },
  };
}

/** Logs what the teacher saw, or changes one of their entries; a refused form keeps what was sent. */
export async function saveObservationAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const { locale, path, ref } = await refOf(data);
  const saved = await getAppContainer().saveObservation.execute({
    ...ref,
    ...observationInput(data),
    timeZone: await teacherTimeZone(),
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  revalidatePath(path);
  redirect(`${path}?tab=observations&saved=observation`);
}

export async function deleteObservationAction(data: FormData): Promise<void> {
  const { path, ref } = await refOf(data);
  await getAppContainer().deleteObservation.execute({
    ...ref,
    observationId: text(data, 'observationId') as ObservationId,
  });
  revalidatePath(path);
  redirect(`${path}?tab=observations`);
}
