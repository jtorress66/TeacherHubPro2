'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { requireUser } from './auth.ts';

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

const pageOf = (locale: Locale) => `/${locale}/app/super-admin/health`;

/** "Refresh now": the worker reads Stripe, Anthropic and Bunny again within a minute. */
export async function refreshHealthAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const done = await getAppContainer().requestHealthRefresh.execute({ actor: user });
  redirect(done.ok ? `${pageOf(locale)}?refresh=started` : pageOf(locale));
}

/** Adds a fixed monthly cost; a wrong name or amount comes back as `?costError=<field>`. */
export async function addFixedCostAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const saved = await getAppContainer().saveFixedCost.execute({
    actor: user,
    name: text(data, 'name'),
    dollars: text(data, 'dollars'),
  });
  if (!saved.ok) {
    const field = 'field' in saved.error ? saved.error.field : 'form';
    redirect(`${pageOf(locale)}?costError=${field}#fixed-costs`);
  }
  revalidatePath(pageOf(locale));
  redirect(`${pageOf(locale)}#fixed-costs`);
}

export async function removeFixedCostAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  await getAppContainer().removeFixedCost.execute({ actor: user, id: text(data, 'id') });
  revalidatePath(pageOf(locale));
  redirect(`${pageOf(locale)}#fixed-costs`);
}
