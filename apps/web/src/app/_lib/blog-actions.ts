'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { isLanguage, type BlogPostId, type Language } from '@thp/domain';
import { createTranslator, isLocale, type Locale, type MessageKey } from '@thp/i18n';
import { getAppContainer } from '../../container.ts';
import { formErrors, rejectedForm } from '../../server/error-messages.ts';
import { submittedValues, type SubmittedValues } from '../../server/form-values.ts';
import { requireUser } from './auth.ts';

export interface BlogFormState {
  readonly values?: SubmittedValues;
  readonly errors?: Readonly<Record<string, string>>;
  /** What the last action did, for its status line. */
  readonly notice?: 'saved' | 'published' | 'unpublished' | 'coverSaved' | 'coverRemoved';
  /** Changes after each success so the form can show it again. */
  readonly version?: number;
}

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

const localeOf = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : 'en';
};

/** The language of the version being written; the page's language when missing. */
const languageOf = (data: FormData, fallback: Language): Language => {
  const value = data.get('language');
  return isLanguage(value) ? value : fallback;
};

const editorPath = (locale: Locale, postId: string, language: Language) =>
  `/${locale}/app/super-admin/blog/${postId}?version=${language}`;

async function actorOf(data: FormData) {
  const locale = localeOf(data);
  const { user } = await requireUser(locale, { needsAccess: false });
  return { locale, actor: user, postId: text(data, 'postId') as BlogPostId };
}

/** Starts a draft and opens it in the editor. */
export async function createBlogPostAction(
  _state: BlogFormState,
  data: FormData,
): Promise<BlogFormState> {
  const { locale, actor } = await actorOf(data);
  const language = languageOf(data, locale);
  const created = await getAppContainer().blog.create.execute({
    actor,
    category: text(data, 'category'),
    locale: language,
    title: text(data, 'title'),
  });
  if (!created.ok) return rejectedForm(created.error, locale, data);
  redirect(editorPath(locale, created.value.id, language));
}

export async function saveBlogPostAction(
  state: BlogFormState,
  data: FormData,
): Promise<BlogFormState> {
  const { locale, actor, postId } = await actorOf(data);
  const language = languageOf(data, locale);
  const saved = await getAppContainer().blog.save.execute({
    actor,
    postId,
    category: text(data, 'category'),
    text: {
      locale: language,
      slug: text(data, 'slug'),
      title: text(data, 'title'),
      description: text(data, 'description'),
      body: text(data, 'body'),
      coverAlt: text(data, 'coverAlt'),
    },
  });
  if (!saved.ok) return rejectedForm(saved.error, locale, data);
  revalidatePath(`/${locale}/app/super-admin/blog`, 'layout');
  return { notice: 'saved', version: (state.version ?? 0) + 1 };
}

const problems: Readonly<Record<string, MessageKey>> = {
  description: 'blog.admin.problem_description',
  body: 'blog.admin.problem_body',
  coverAlt: 'blog.admin.problem_coverAlt',
};

/** Publishes or unpublishes one language version, saying what is missing when it cannot. */
export async function publishBlogAction(
  state: BlogFormState,
  data: FormData,
): Promise<BlogFormState> {
  const { locale, actor, postId } = await actorOf(data);
  const published = text(data, 'intent') === 'publish';
  const done = await getAppContainer().blog.setPublished.execute({
    actor,
    postId,
    locale: languageOf(data, locale),
    published,
  });
  if (!done.ok) {
    const field = 'field' in done.error ? done.error.field : '';
    const problem = problems[field];
    if (problem !== undefined) {
      return { errors: { form: createTranslator(locale)(problem) } };
    }
    return { errors: { form: Object.values(formErrors(done.error, locale)).join(' ') } };
  }
  revalidatePath(`/${locale}/app/super-admin/blog`, 'layout');
  revalidatePath(`/${locale}/blog`, 'layout');
  return { notice: published ? 'published' : 'unpublished', version: (state.version ?? 0) + 1 };
}

export async function uploadBlogCoverAction(
  state: BlogFormState,
  data: FormData,
): Promise<BlogFormState> {
  const { locale, actor, postId } = await actorOf(data);
  const file = data.get('cover');
  if (!(file instanceof File) || file.size === 0) {
    return { errors: { cover: createTranslator(locale)('attachments.noFile') } };
  }
  const done = await getAppContainer().blog.uploadCover.execute({
    actor,
    postId,
    bytes: new Uint8Array(await file.arrayBuffer()),
  });
  if (!done.ok) {
    return { errors: { cover: Object.values(formErrors(done.error, locale)).join(' ') } };
  }
  revalidatePath(`/${locale}/app/super-admin/blog`, 'layout');
  return { notice: 'coverSaved', version: (state.version ?? 0) + 1 };
}

/** Takes the cover photo off the post, so its branded cover is used again. */
export async function removeBlogCoverAction(
  state: BlogFormState,
  data: FormData,
): Promise<BlogFormState> {
  const { locale, actor, postId } = await actorOf(data);
  const done = await getAppContainer().blog.removeCover.execute({ actor, postId });
  if (!done.ok) return { errors: formErrors(done.error, locale) };
  revalidatePath(`/${locale}/app/super-admin/blog`, 'layout');
  revalidatePath(`/${locale}/blog`, 'layout');
  return { notice: 'coverRemoved', version: (state.version ?? 0) + 1 };
}

/** Deletes the post with every language, once the box saying so is ticked. */
export async function deleteBlogPostAction(
  _state: BlogFormState,
  data: FormData,
): Promise<BlogFormState> {
  const { locale, actor, postId } = await actorOf(data);
  if (data.get('confirm') !== 'yes') {
    return { errors: { confirm: createTranslator(locale)('blog.admin.deleteCheck') } };
  }
  const done = await getAppContainer().blog.remove.execute({ actor, postId });
  if (!done.ok) return { errors: formErrors(done.error, locale), values: submittedValues(data) };
  revalidatePath(`/${locale}/blog`, 'layout');
  redirect(`/${locale}/app/super-admin/blog`);
}
