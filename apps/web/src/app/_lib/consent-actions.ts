'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ClassId, ConsentRequestId, StudentId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { formErrors, rejectedForm } from '../../server/error-messages.ts';
import type { SubmittedValues } from '../../server/form-values.ts';
import { requireUser } from './auth.ts';

export interface ConsentFormState {
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  readonly saved?: boolean;
  /** What happened, in words (how many reminders went out). */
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

/** Asks the whole school's families ("school") or one class's. */
export async function postConsentAction(
  state: ConsentFormState,
  data: FormData,
): Promise<ConsentFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const audience = text(data, 'audience');
  const posted = await getAppContainer().postConsentRequest.execute({
    actor: user,
    classId: audience === 'school' || audience === '' ? null : (audience as ClassId),
    kind: text(data, 'kind'),
    title: text(data, 'title'),
    details: text(data, 'details'),
    dueDate: text(data, 'dueDate'),
  });
  if (!posted.ok) return rejectedForm(posted.error, locale, data);
  revalidatePath(`/${locale}/app/consent`);
  return { saved: true, version: (state.version ?? 0) + 1 };
}

/** Saves what families must agree to first; an unticked box means off. */
export async function setConsentRulesAction(
  _state: ConsentFormState,
  data: FormData,
): Promise<ConsentFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const saved = await getAppContainer().setConsentRules.execute({
    actor: user,
    studentLinks: data.get('studentLinks') === 'on',
    aiUse: text(data, 'aiUse'),
  });
  if (!saved.ok) return { errors: formErrors(saved.error, locale) };
  revalidatePath(`/${locale}/app/consent`);
  return { saved: true };
}

/** Deletes a request with its answers, then shows the list with a note. */
export async function deleteConsentAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const deleted = await getAppContainer().deleteConsentRequest.execute({
    actor: user,
    requestId: text(data, 'requestId') as ConsentRequestId,
  });
  revalidatePath(`/${locale}/app/consent`);
  redirect(`/${locale}/app/consent${deleted.ok ? '?deleted=1' : ''}`);
}

/** Emails a fresh family link to every family still waiting, or to one family. */
export async function remindConsentAction(
  state: ConsentFormState,
  data: FormData,
): Promise<ConsentFormState> {
  const locale = localeOf(data);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const studentId = text(data, 'studentId');
  const reminded = await getAppContainer().remindConsentFamilies.execute({
    actor: user,
    requestId: text(data, 'requestId') as ConsentRequestId,
    ...(studentId === '' ? {} : { studentId: studentId as StudentId }),
  });
  if (!reminded.ok) return { errors: formErrors(reminded.error, locale) };
  const { sent, noEmail } = reminded.value;
  return {
    saved: true,
    version: (state.version ?? 0) + 1,
    message:
      noEmail === 0
        ? t('consent.reminded', { sent })
        : t('consent.remindedNoEmail', { sent, noEmail }),
  };
}

/** A family answers a request from their portal, typing their name to sign. */
export async function answerConsentAction(
  state: ConsentFormState,
  data: FormData,
): Promise<ConsentFormState> {
  const locale = localeOf(data);
  const t = createTranslator(locale);
  const token = text(data, 'token');
  const answered = await getAppContainer().answerConsent.execute({
    token,
    requestId: text(data, 'requestId') as ConsentRequestId,
    decision: text(data, 'decision'),
    signedName: text(data, 'signedName'),
  });
  if (!answered.ok) {
    const { error } = answered;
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
