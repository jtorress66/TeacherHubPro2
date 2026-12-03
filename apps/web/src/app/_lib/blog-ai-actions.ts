'use server';

import { redirect } from 'next/navigation';
import { isLanguage, type BlogPostId, type Language } from '@thp/domain';
import { isLocale, type Locale } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { formErrors } from '../../server/error-messages.ts';
import { requireUser } from './auth.ts';

export interface BlogAiState {
  readonly errors?: Readonly<Record<string, string>>;
}

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

const languageOf = (data: FormData, fallback: Language): Language => {
  const value = data.get('language');
  return isLanguage(value) ? value : fallback;
};

const listPath = (locale: Locale) => `/${locale}/app/super-admin/blog`;

/** The form-level message for a refused request (over budget, not allowed, ...). */
const refused = (error: Parameters<typeof formErrors>[0], locale: Locale): BlogAiState => ({
  errors: { form: Object.values(formErrors(error, locale)).join(' ') },
});

/** "Suggest topics": the worker suggests them; the page waits for the job, then lists them. */
export async function suggestBlogTopicsAction(
  _state: BlogAiState,
  data: FormData,
): Promise<BlogAiState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const language = languageOf(data, locale);
  const job = await getAppContainer().blog.startTopics.execute({ actor: user, locale: language });
  if (!job.ok) return refused(job.error, locale);
  redirect(`${listPath(locale)}?topics=${job.value.id}&version=${language}`);
}

/** "Draft this post" or "Draft with AI": the worker writes it; the page then opens the draft. */
export async function draftBlogPostAction(
  _state: BlogAiState,
  data: FormData,
): Promise<BlogAiState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const job = await getAppContainer().blog.startDraft.execute({
    actor: user,
    locale: languageOf(data, locale),
    topic: {
      title: text(data, 'title'),
      angle: text(data, 'angle'),
      category: text(data, 'category'),
    },
  });
  if (!job.ok) return refused(job.error, locale);
  redirect(`${listPath(locale)}?draft=${job.value.id}`);
}

/** "Translate": the worker drafts the chosen languages from this version. */
export async function translateBlogPostAction(
  _state: BlogAiState,
  data: FormData,
): Promise<BlogAiState> {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  const postId = text(data, 'postId');
  const from = languageOf(data, locale);
  const job = await getAppContainer().blog.startTranslation.execute({
    actor: user,
    postId: postId as BlogPostId,
    from,
    to: data.getAll('to').filter(isLanguage),
  });
  if (!job.ok) return refused(job.error, locale);
  redirect(`${listPath(locale)}/${postId}?version=${from}&translate=${job.value.id}`);
}
