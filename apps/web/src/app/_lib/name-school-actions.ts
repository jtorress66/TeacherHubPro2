'use server';

import { redirect } from 'next/navigation';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { rejectedForm } from '../../server/error-messages.ts';
import type { FormState } from './actions.ts';
import { requireUser } from './auth.ts';

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

/** Names a new school (adding the town when another school has the name), then opens the app. */
export async function nameSchoolAction(_state: FormState, data: FormData): Promise<FormState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale);
  const named = await getAppContainer().nameSchool.execute({
    actor: user,
    name: text(data, 'name'),
    town: text(data, 'town'),
  });
  if (!named.ok) return rejectedForm(named.error, locale, data);
  redirect(`/${locale}/app`);
}
