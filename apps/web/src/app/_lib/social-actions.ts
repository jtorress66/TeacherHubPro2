'use server';

import { revalidatePath } from 'next/cache';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { requireUser } from './auth.ts';

export interface SocialDraftState {
  /** What the last press of "Draft now" did. */
  readonly outcome?: 'started' | 'running' | 'over_budget';
}

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const page = (locale: Locale) => `/${locale}/app/super-admin/marketing`;

/** "Draft now": the worker drafts this week's social posts within a minute or two. */
export async function draftSocialPostsAction(
  _state: SocialDraftState,
  data: FormData,
): Promise<SocialDraftState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const done = await getAppContainer().requestSocialPosts.execute({ actor: user });
  if (!done.ok) return done.error.code === 'over_budget' ? { outcome: 'over_budget' } : {};
  revalidatePath(page(locale));
  return { outcome: done.value };
}

/** "Mark as posted" or "Dismiss" on a drafted social post. */
export async function decideSocialPostAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const id = data.get('id');
  if (typeof id !== 'string') return;
  await getAppContainer().decideSocialPost.execute({
    actor: user,
    id,
    decision: data.get('decision') === 'posted' ? 'posted' : 'dismissed',
  });
  revalidatePath(page(locale));
}
