'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { languages, type Language, type LeadId } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { requireUser } from './auth.ts';

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const textOf = (data: FormData, name: string): string => {
  const value = data.get(name);
  return typeof value === 'string' ? value : '';
};

const page = (locale: Locale) => `/${locale}/app/super-admin/leads`;

/** "Draft outreach letter": the worker drafts it within a minute. */
export async function requestOutreachAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const asked = await getAppContainer().requestOutreachLetter.execute({
    actor: user,
    leadId: textOf(data, 'leadId') as LeadId,
  });
  revalidatePath(page(locale));
  if (!asked.ok && asked.error.code === 'over_budget') {
    redirect(`${page(locale)}?notice=overBudget`);
  }
}

/** "Send letter": the letter as edited, signed in the chosen language. */
export async function sendOutreachAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const chosen = textOf(data, 'language');
  const sent = await getAppContainer().sendOutreachLetter.execute({
    actor: user,
    letterId: textOf(data, 'letterId'),
    language: (languages as readonly string[]).includes(chosen) ? (chosen as Language) : 'en',
    subject: textOf(data, 'subject'),
    body: textOf(data, 'body'),
  });
  revalidatePath(page(locale));
  const notice = sent.ok ? 'sent' : 'field' in sent.error ? 'emptyBody' : 'failed';
  redirect(`${page(locale)}?notice=${notice}`);
}

/** "Dismiss": the letter goes away; the lead is not touched. */
export async function dismissOutreachAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  await getAppContainer().dismissOutreachLetter.execute({
    actor: user,
    letterId: textOf(data, 'letterId'),
  });
  revalidatePath(page(locale));
}
