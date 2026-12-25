'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ClassId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { requireUser } from './auth.ts';
import type { LiveFormState } from './live-actions.ts';
import { teacherTimeZone } from './time-zone.ts';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value.trim() : '';
};

async function classOf(data: FormData) {
  const raw = data.get('locale');
  const locale: Locale = isLocale(raw) ? raw : 'en';
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId') as ClassId;
  return {
    locale,
    path: `/${locale}/app/classes/${classId}/curriculum-map`,
    ref: { actor: user, classId },
  };
}

/** Chooses which standards the class's map follows; a refused form keeps what was sent. */
export async function chooseClassMapAction(
  _state: LiveFormState,
  data: FormData,
): Promise<LiveFormState> {
  const { locale, path, ref } = await classOf(data);
  const chosen = await getAppContainer().chooseClassMap.execute({
    ...ref,
    choice: {
      standardsList: text(data, 'standardsList'),
      subject: text(data, 'subject'),
      grade: text(data, 'grade'),
      course: text(data, 'standardsCourse'),
    },
  });
  if (!chosen.ok) {
    const { error } = chosen;
    const refused = rejectedForm(error, locale, data);
    const noStandards =
      'field' in error && error.field === 'subject' && error.code === 'not_allowed';
    return noStandards
      ? { ...refused, errors: { subject: createTranslator(locale)('standards.mapNoStandards') } }
      : refused;
  }
  revalidatePath(path);
  redirect(path);
}

/** Marks a standard as taught today, or takes it back; the page stays where it is. */
export async function markStandardTaughtAction(data: FormData): Promise<void> {
  const { path, ref } = await classOf(data);
  await getAppContainer().markStandardTaught.execute({
    ...ref,
    code: text(data, 'code'),
    taught: text(data, 'taught') === 'yes',
    timeZone: await teacherTimeZone(),
  });
  revalidatePath(path);
}
