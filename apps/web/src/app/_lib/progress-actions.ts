'use server';

import { revalidatePath } from 'next/cache';
import type { ClassId, ProgressBatchId, ProgressReportId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { formErrors } from '../../server/error-messages.ts';
import { requireUser } from './auth.ts';

export interface ProgressFormState {
  readonly errors?: Readonly<Record<string, string>>;
  readonly saved?: boolean;
  /** What happened, in words (how many reports or reminders went out). */
  readonly message?: string;
  /** Changes after each save, so the form starts empty again. */
  readonly version?: number;
}

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

/** Sends every student's family a copy of their report card, to read and sign. */
export async function sendProgressAction(
  state: ProgressFormState,
  data: FormData,
): Promise<ProgressFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const classId = text(data, 'classId') as ClassId;
  const sent = await getAppContainer().sendProgressReports.execute({
    actor: user,
    classId,
    title: text(data, 'title'),
  });
  if (!sent.ok) return { errors: formErrors(sent.error, locale) };
  revalidatePath(`/${locale}/app/classes/${classId}/report-cards`);
  return {
    message: createTranslator(locale)('progress.sent', { count: sent.value.sent }),
    version: (state.version ?? 0) + 1,
  };
}

/** Emails a fresh portal link to every family that has not signed yet. */
export async function remindProgressAction(
  _state: ProgressFormState,
  data: FormData,
): Promise<ProgressFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const reminded = await getAppContainer().remindProgressFamilies.execute({
    actor: user,
    classId: text(data, 'classId') as ClassId,
    batchId: text(data, 'batchId') as ProgressBatchId,
  });
  if (!reminded.ok) return { errors: formErrors(reminded.error, locale) };
  return { message: createTranslator(locale)('progress.reminded', reminded.value) };
}

/** A family signs, from their portal, that they read a progress report. */
export async function signProgressAction(
  state: ProgressFormState,
  data: FormData,
): Promise<ProgressFormState> {
  const locale = localeOf(data);
  const t = createTranslator(locale);
  const token = text(data, 'token');
  const signed = await getAppContainer().signProgressReport.execute({
    token,
    reportId: text(data, 'reportId') as ProgressReportId,
    signedName: text(data, 'signedName'),
  });
  if (!signed.ok) {
    const { error } = signed;
    if ('code' in error && error.code === 'rate_limited') {
      return { errors: { form: t('consent.portalTooMany') } };
    }
    if ('code' in error && error.code === 'not_found') {
      return { errors: { form: t('family.notFound') } };
    }
    return { errors: formErrors(error, locale) };
  }
  revalidatePath(`/${locale}/p/${token}`);
  return { saved: true, version: (state.version ?? 0) + 1 };
}
