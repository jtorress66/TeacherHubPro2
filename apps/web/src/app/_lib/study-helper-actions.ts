'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ClassId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import type { SubmittedValues } from '../../server/form-values.ts';
import { helperQuestion, helperSettings, studentSwitch } from '../../server/study-helper-form.ts';
import { requireUser } from './auth.ts';
import { throttle } from './limits.ts';
import { teacherTimeZone } from './time-zone.ts';

export interface HelperFormState {
  /** What was sent, when it was refused, so the form shows it again. */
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

/**
 * A student asks the study helper from their personal link: the link's token is the key. The
 * worker answers; the page refreshes until the reply is there.
 */
export async function askStudyHelperAction(
  _state: HelperFormState,
  data: FormData,
): Promise<HelperFormState> {
  const locale = localeOf(data);
  const token = text(data, 'token');
  const limited = await throttle([['linkSubmit', token]]);
  if (limited !== null) return rejectedForm(limited, locale, data);
  const question = helperQuestion(data);
  const asked = await getAppContainer().askStudyHelper.execute({
    token,
    ...question,
    language: locale,
  });
  if (!asked.ok) {
    if ('code' in asked.error && asked.error.code === 'rate_limited') {
      const t = createTranslator(locale);
      return {
        errors: { form: t('skills.helperOneAtATime') },
        values: rejectedForm(asked.error, locale, data).values,
      };
    }
    return rejectedForm(asked.error, locale, data);
  }
  const page = `/${locale}/s/${token}/helper`;
  revalidatePath(page);
  redirect(`${page}?topic=${encodeURIComponent(question.standard)}`);
}

const helperPage = (locale: Locale, classId: string) => `/${locale}/app/classes/${classId}/helper`;

/** The teacher turns the class's helper on or off and sets its daily limit. */
export async function saveHelperSettingsAction(
  _state: HelperFormState,
  data: FormData,
): Promise<HelperFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId') as ClassId;
  const saved = await getAppContainer().saveStudyHelperSettings.execute({
    actor: user,
    classId,
    ...helperSettings(data),
    timeZone: await teacherTimeZone(),
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  revalidatePath(helperPage(locale, classId));
  redirect(`${helperPage(locale, classId)}?done=saved`);
}

/** The teacher turns the helper off (or back on) for one student. */
export async function switchStudentHelperAction(
  _state: HelperFormState,
  data: FormData,
): Promise<HelperFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId') as ClassId;
  const switched = await getAppContainer().setStudentStudyHelper.execute({
    actor: user,
    classId,
    ...studentSwitch(data),
  });
  if (!switched.ok) return rejectedForm(switched.error, locale, data);
  revalidatePath(helperPage(locale, classId));
  redirect(`${helperPage(locale, classId)}#student-${encodeURIComponent(text(data, 'studentId'))}`);
}
