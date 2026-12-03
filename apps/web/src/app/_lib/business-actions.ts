'use server';

import { revalidatePath } from 'next/cache';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { requireUser } from './auth.ts';

export interface BriefRequestState {
  /** What the last press of "Write today's brief now" did. */
  readonly outcome?: 'requested' | 'exists' | 'over_budget';
}

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

/** Asks the worker for today's brief; it is written within a few minutes. */
export async function requestBriefAction(
  _state: BriefRequestState,
  data: FormData,
): Promise<BriefRequestState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const done = await getAppContainer().requestBusinessBrief.execute({ actor: user });
  if (!done.ok) return {};
  revalidatePath(`/${locale}/app/super-admin/assistant`);
  return { outcome: done.value };
}
