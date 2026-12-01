'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ApplicationId, ClassId } from '@thp/domain';
import { createTranslator, isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { applicationErrors, applicationFormFrom } from '../../server/application-form.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { submittedValues, type SubmittedValues } from '../../server/form-values.ts';
import { requireUser } from './auth.ts';
import { callerAddress } from './limits.ts';

export interface AdmissionFormState {
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  readonly saved?: boolean;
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

/** Opens or closes applications and sets the grades and school years offered. */
export async function saveAdmissionSettingsAction(
  state: AdmissionFormState,
  data: FormData,
): Promise<AdmissionFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const saved = await getAppContainer().saveAdmissionSettings.execute({
    actor: user,
    enabled: data.get('enabled') === 'on',
    grades: data.getAll('grades').filter((g): g is string => typeof g === 'string'),
    schoolYears: text(data, 'schoolYears').split(/\r?\n/u),
    welcome: text(data, 'welcome'),
    welcomeEs: text(data, 'welcomeEs'),
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  revalidatePath(`/${locale}/app/applications`);
  return { saved: true, values: submittedValues(data), version: (state.version ?? 0) + 1 };
}

/** Makes a new public link; the old one stops working. */
export async function newApplicationLinkAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const renewed = await getAppContainer().newApplicationLink.execute({ actor: user });
  revalidatePath(`/${locale}/app/applications`);
  redirect(`/${locale}/app/applications${renewed.ok ? '?renewed=1' : ''}`);
}

/** A family sends an application from the school's public link. */
export async function submitApplicationAction(
  _state: AdmissionFormState,
  data: FormData,
): Promise<AdmissionFormState> {
  const locale = localeOf(data);
  const code = text(data, 'code');
  const sent = await getAppContainer().submitApplication.execute({
    code,
    address: await callerAddress(),
    language: locale,
    trap: text(data, 'website'),
    form: applicationFormFrom(data),
  });
  if (!sent.ok) {
    return { errors: applicationErrors(sent.error, locale), values: submittedValues(data) };
  }
  redirect(`/${locale}/apply/${encodeURIComponent(code)}?sent=1`);
}

/** Moves an application along and keeps the school's notes. */
export async function updateApplicationAction(
  state: AdmissionFormState,
  data: FormData,
): Promise<AdmissionFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const id = text(data, 'applicationId') as ApplicationId;
  const updated = await getAppContainer().updateApplication.execute({
    actor: user,
    applicationId: id,
    status: text(data, 'status'),
    staffNotes: text(data, 'staffNotes'),
  });
  if (!updated.ok) return rejectedForm(updated.error, locale, data);
  revalidatePath(`/${locale}/app/applications/${id}`);
  return { saved: true, values: submittedValues(data), version: (state.version ?? 0) + 1 };
}

/** Adds an accepted application's children to the classes chosen for them. */
export async function enrollApplicantAction(
  _state: AdmissionFormState,
  data: FormData,
): Promise<AdmissionFormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const id = text(data, 'applicationId') as ApplicationId;
  const enrolled = await getAppContainer().enrollApplicant.execute({
    actor: user,
    applicationId: id,
    placements: data
      .getAll('placement')
      .map((value) => (typeof value === 'string' && value !== '' ? (value as ClassId) : null)),
  });
  if (!enrolled.ok) {
    const t = createTranslator(locale);
    if ('field' in enrolled.error && enrolled.error.field === 'placements') {
      return { errors: { form: t('admissions.enrollNone') }, values: submittedValues(data) };
    }
    if ('field' in enrolled.error && enrolled.error.field === 'status') {
      return {
        errors: { form: t('admissions.enrollNeedsAccepted') },
        values: submittedValues(data),
      };
    }
    return rejectedForm(enrolled.error, locale, data);
  }
  revalidatePath(`/${locale}/app/applications`);
  redirect(`/${locale}/app/applications/${encodeURIComponent(id)}?enrolled=1`);
}

/** Deletes an application, then shows the list with a note. */
export async function deleteApplicationAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const deleted = await getAppContainer().deleteApplication.execute({
    actor: user,
    applicationId: text(data, 'applicationId') as ApplicationId,
  });
  revalidatePath(`/${locale}/app/applications`);
  redirect(`/${locale}/app/applications${deleted.ok ? '?deleted=1' : ''}`);
}
