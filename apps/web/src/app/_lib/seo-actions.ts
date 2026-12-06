'use server';

import { revalidatePath } from 'next/cache';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { requireUser } from './auth.ts';

export interface SeoRefreshState {
  /** What the last press of "Refresh now" did. */
  readonly outcome?: 'started' | 'running' | 'over_budget';
}

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

/** Asks the worker to collect the search numbers again; they arrive within a minute or two. */
export async function refreshSeoAction(
  _state: SeoRefreshState,
  data: FormData,
): Promise<SeoRefreshState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const done = await getAppContainer().requestSeoRefresh.execute({ actor: user });
  if (!done.ok) return {};
  revalidatePath(`/${locale}/app/super-admin/seo`);
  return { outcome: done.value };
}

/** Asks the worker to run the site audit now; it starts within a minute and takes a few. */
export async function runSiteAuditAction(
  _state: SeoRefreshState,
  data: FormData,
): Promise<SeoRefreshState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const done = await getAppContainer().requestSiteAudit.execute({ actor: user });
  if (!done.ok) return {};
  revalidatePath(`/${locale}/app/super-admin/seo`);
  return { outcome: done.value };
}

/** "Suggest fixes now": the worker drafts better search titles and descriptions within minutes. */
export async function suggestSnippetFixesAction(
  _state: SeoRefreshState,
  data: FormData,
): Promise<SeoRefreshState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const done = await getAppContainer().requestSnippetFixes.execute({ actor: user });
  if (!done.ok) return done.error.code === 'over_budget' ? { outcome: 'over_budget' } : {};
  revalidatePath(`/${locale}/app/super-admin/seo`);
  return { outcome: done.value };
}

/** "Use this" or "Dismiss" on a drafted search title and description. */
export async function decideSnippetFixAction(data: FormData): Promise<void> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const fixId = data.get('fixId');
  if (typeof fixId !== 'string') return;
  const app = getAppContainer();
  const decide = data.get('decision') === 'use' ? app.applySnippetFix : app.dismissSnippetFix;
  await decide.execute({ actor: user, fixId });
  revalidatePath(`/${locale}/app/super-admin/seo`);
}
