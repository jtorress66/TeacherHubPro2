'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ClassId, StudentId } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { profileChoices } from '../../server/profile-form.ts';
import { requireUser } from './auth.ts';
import type { LiveFormState } from './live-actions.ts';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

/** Saves what helps a student learn and their interests; a refused form keeps what was sent. */
export async function setSupportsAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const raw = data.get('locale');
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId') as ClassId;
  const studentId = text(data, 'studentId') as StudentId;
  const saved = await getAppContainer().setStudentSupports.execute({
    actor: user,
    classId,
    studentId,
    ...profileChoices(data),
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  const page = `/${locale}/app/classes/${classId}/students/${studentId}`;
  revalidatePath(page);
  redirect(`${page}?saved=supports#supports`);
}

/** Saves which supports the family sees; none ticked stops sharing. */
export async function shareSupportsAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const raw = data.get('locale');
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId') as ClassId;
  const studentId = text(data, 'studentId') as StudentId;
  const saved = await getAppContainer().shareSupports.execute({
    actor: user,
    classId,
    studentId,
    supports: data.getAll('shared').filter((one): one is string => typeof one === 'string'),
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  const page = `/${locale}/app/classes/${classId}/students/${studentId}`;
  revalidatePath(page);
  const note = saved.value.shared.length > 0 ? 'shared' : 'unshared';
  redirect(`${page}?saved=${note}#family-supports`);
}
