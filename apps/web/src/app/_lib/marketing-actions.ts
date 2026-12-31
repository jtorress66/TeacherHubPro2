'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  decodeArrival,
  demoRequest,
  leadStatuses,
  localDateIn,
  type LeadId,
  type LeadStatus,
} from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { callerAddress, throttle } from './limits.ts';
import type { SubmittedValues } from '../../server/form-values.ts';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import { requireUser } from './auth.ts';
import { ARRIVAL_COOKIE } from '../../server/arrival.ts';

export interface LeadFormState {
  /** What the teacher sent, when it was refused, so the form shows it again. */
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  readonly sent?: boolean;
}

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value.trim() : '';
};

const optional = (data: FormData, key: string): string | null => {
  const value = text(data, key);
  return value === '' ? null : value;
};

/** The contact form and the chat's "leave my details" form: a lead for the team. */
export async function captureLeadAction(
  _state: LeadFormState,
  data: FormData,
): Promise<LeadFormState> {
  const locale = localeOf(data);
  const limited = await throttle([['contact', await callerAddress()]]);
  if (limited !== null) return rejectedForm(limited, locale, data);
  const captured = await getAppContainer().captureLead.execute({
    name: text(data, 'name'),
    email: text(data, 'email'),
    organization: optional(data, 'organization'),
    role: text(data, 'role') || 'other',
    phone: optional(data, 'phone'),
    interest: text(data, 'interest') || 'other',
    source: text(data, 'source') === 'chat' ? 'chat' : 'contact',
    message: optional(data, 'message'),
    locale,
    page: optional(data, 'page'),
    arrival: decodeArrival((await cookies()).get(ARRIVAL_COOKIE)?.value),
  });
  if (!captured.ok) return rejectedForm(captured.error, locale, data);
  return { sent: true };
}

/** A school asks for a demonstration on a day it prefers: a lead for the team to answer. */
export async function requestDemoAction(
  _state: LeadFormState,
  data: FormData,
): Promise<LeadFormState> {
  const locale = localeOf(data);
  const limited = await throttle([['contact', await callerAddress()]]);
  if (limited !== null) return rejectedForm(limited, locale, data);
  const request = demoRequest({
    organization: text(data, 'organization'),
    day: text(data, 'day'),
    time: text(data, 'time'),
    teachers: text(data, 'teachers'),
    place: text(data, 'place'),
    notes: text(data, 'notes'),
    today: localDateIn(new Date(), 'UTC'),
  });
  if (!request.ok) return rejectedForm(request.error, locale, data);
  const captured = await getAppContainer().captureLead.execute({
    name: text(data, 'name'),
    email: text(data, 'email'),
    organization: text(data, 'organization'),
    role: text(data, 'role') || 'other',
    phone: null,
    interest: 'demo',
    source: 'contact',
    message: request.value,
    locale,
    page: optional(data, 'page'),
    arrival: decodeArrival((await cookies()).get(ARRIVAL_COOKIE)?.value),
  });
  if (!captured.ok) return rejectedForm(captured.error, locale, data);
  return { sent: true };
}

/** A super admin marks a lead as contacted or closed. */
export async function updateLeadStatusAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const status = text(data, 'status');
  if (!(leadStatuses as readonly string[]).includes(status)) return;
  await getAppContainer().updateLeadStatus.execute({
    actor: user,
    leadId: text(data, 'leadId') as LeadId,
    status: status as LeadStatus,
  });
  revalidatePath(`/${locale}/app/super-admin/leads`);
}

/** A super admin turns the automatic emails to leads and new accounts on or off. */
export async function setFollowUpSwitchAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  await getAppContainer().setFollowUpSwitch.execute({
    actor: user,
    on: text(data, 'on') === 'true',
  });
  revalidatePath(`/${locale}/app/super-admin/leads`);
}

/** The unsubscribe link's button: that address gets no more check-in emails. */
export async function unsubscribeAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const done = await getAppContainer().unsubscribeFromFollowUps.execute({
    token: text(data, 'token'),
  });
  redirect(`/${locale}/unsubscribe?${done.ok ? 'done=1' : 'invalid=1'}`);
}
