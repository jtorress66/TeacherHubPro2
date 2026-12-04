'use client';

import { startTransition, useActionState } from 'react';
import {
  blogCategories,
  blogKinds,
  maxPictureBytes,
  type BlogPost,
  type BlogTranslation,
  type Language,
} from '@thp/domain';
import { createTranslator, localeInfo, locales, type Locale } from '@thp/i18n';
import {
  createBlogPostAction,
  deleteBlogPostAction,
  publishBlogAction,
  removeBlogCoverAction,
  saveBlogPostAction,
  uploadBlogCoverAction,
  type BlogFormState,
} from '../app/_lib/blog-actions.ts';
import { prefill } from '../server/form-values.ts';
import { ErrorText, Select, TextArea } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';
import { shrinkPicture } from './shrink-picture.ts';

const initial: BlogFormState = {};

const categoryOptions = (t: ReturnType<typeof createTranslator>) =>
  blogCategories.map((category) => ({ id: category, name: t(`blog.categories.${category}`) }));

/** Starts a post or free resource: its kind, topic, first language and title. */
export function NewBlogPostForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(createBlogPostAction, initial);
  const sent = prefill(state.values);
  return (
    <form action={action} className="card stack" aria-label={t('blog.admin.newPost')} noValidate>
      <h2>{t('blog.admin.newPost')}</h2>
      <input type="hidden" name="locale" value={locale} />
      <FormAlert message={state.errors?.form} />
      <Select
        id="new-kind"
        name="kind"
        label={t('blog.admin.kind')}
        options={blogKinds.map((kind) => ({ id: kind, name: t(`blog.kinds.${kind}`) }))}
        defaultValue={sent.text('kind', 'article')}
        error={state.errors?.kind}
      />
      <Select
        id="new-category"
        name="category"
        label={t('blog.admin.category')}
        options={categoryOptions(t)}
        defaultValue={sent.text('category')}
        error={state.errors?.category}
      />
      <Select
        id="new-language"
        name="language"
        label={t('blog.admin.language')}
        options={locales.map((l) => ({ id: l, name: localeInfo[l].nativeName }))}
        defaultValue={sent.text('language', locale)}
      />
      <Field
        id="new-title"
        name="title"
        label={t('blog.admin.postTitle')}
        defaultValue={sent.text('title')}
        error={state.errors?.title}
        required
      />
      <div className="button-row">
        <Submit label={t('blog.admin.create')} />
      </div>
    </form>
  );
}

/** One language version: title, address, description, article, cover description and topic. */
export function BlogTranslationForm(props: {
  readonly locale: Locale;
  readonly post: BlogPost;
  readonly language: Language;
  readonly translation: BlogTranslation | null;
}) {
  const { locale, post, language, translation } = props;
  const t = createTranslator(locale);
  const [state, action] = useActionState(saveBlogPostAction, initial);
  const sent = prefill(state.values);
  return (
    <form
      key={`${String(state.version ?? 0)}-${sent.key}`}
      action={action}
      className="card stack"
      aria-label={t('blog.admin.write', { language: localeInfo[language].nativeName })}
      noValidate
    >
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="postId" value={post.id} />
      <input type="hidden" name="language" value={language} />
      <FormAlert message={state.errors?.form} />
      <Select
        id="post-category"
        name="category"
        label={t('blog.admin.category')}
        options={categoryOptions(t)}
        defaultValue={sent.text('category', post.category)}
        error={state.errors?.category}
      />
      <Field
        id="post-title"
        name="title"
        label={t('blog.admin.postTitle')}
        defaultValue={sent.text('title', translation?.title)}
        error={state.errors?.title}
        required
      />
      <Field
        id="post-slug"
        name="slug"
        label={t('blog.admin.slug')}
        hint={t('blog.admin.slugHint', { locale: language })}
        defaultValue={sent.text('slug', translation?.slug)}
        error={state.errors?.slug}
        required
      />
      <TextArea
        id="post-description"
        name="description"
        label={t('blog.admin.description')}
        hint={t('blog.admin.descriptionHint')}
        defaultValue={sent.text('description', translation?.description)}
        error={state.errors?.description}
        rows={2}
      />
      <TextArea
        id="post-body"
        name="body"
        label={t('blog.admin.body')}
        hint={t('blog.admin.bodyHint')}
        defaultValue={sent.text('body', translation?.body)}
        error={state.errors?.body}
        rows={18}
      />
      <Field
        id="post-cover-alt"
        name="coverAlt"
        label={t('blog.admin.coverAlt')}
        hint={t('blog.admin.coverAltHint')}
        defaultValue={sent.text('coverAlt', translation?.coverAlt)}
        error={state.errors?.coverAlt}
      />
      <Field
        id="post-image-credit"
        name="imageCredit"
        label={t('blog.admin.imageCredit')}
        hint={t('blog.admin.imageCreditHint')}
        defaultValue={sent.text('imageCredit', post.imageCredit)}
        error={state.errors?.imageCredit}
      />
      <div className="button-row">
        <Submit label={t('blog.admin.save')} />
      </div>
      {state.notice === 'saved' ? (
        <p role="status" className="notice">
          {t('blog.admin.saved')}
        </p>
      ) : null}
    </form>
  );
}

/** Publish or Unpublish, for one language version that exists. */
export function BlogPublishForm(props: {
  readonly locale: Locale;
  readonly postId: string;
  readonly language: Language;
  readonly published: boolean;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(publishBlogAction, initial);
  return (
    <form action={action} className="stack" aria-label={t('blog.admin.publish')}>
      <input type="hidden" name="locale" value={props.locale} />
      <input type="hidden" name="postId" value={props.postId} />
      <input type="hidden" name="language" value={props.language} />
      <input type="hidden" name="intent" value={props.published ? 'unpublish' : 'publish'} />
      <div className="button-row">
        <Submit label={props.published ? t('blog.admin.unpublish') : t('blog.admin.publish')} />
      </div>
      <FormAlert message={state.errors?.form} />
      {state.notice === 'published' || state.notice === 'unpublished' ? (
        <p role="status" className="notice">
          {t(`blog.admin.${state.notice}Notice`)}
        </p>
      ) : null}
    </form>
  );
}

export function BlogCoverForm(props: { readonly locale: Locale; readonly postId: string }) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(uploadBlogCoverAction, initial);
  const error = state.errors?.cover;
  // A large photo is made smaller in the browser first, so any picture uploads.
  const upload = async (data: FormData) => {
    const file = data.get('cover');
    if (file instanceof File && file.size > 0) {
      data.set('cover', await shrinkPicture(file, maxPictureBytes - 64 * 1024));
    }
    startTransition(() => {
      action(data);
    });
  };
  return (
    <form action={upload} className="stack" aria-label={t('blog.admin.cover')}>
      <input type="hidden" name="locale" value={props.locale} />
      <input type="hidden" name="postId" value={props.postId} />
      <div className="field">
        <label htmlFor="post-cover">{t('blog.admin.cover')}</label>
        <input
          id="post-cover"
          name="cover"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          aria-invalid={error === undefined ? undefined : true}
          aria-describedby={error === undefined ? 'post-cover-hint' : 'post-cover-error'}
        />
        {error === undefined ? (
          <p id="post-cover-hint" className="hint">
            {t('blog.admin.coverHint')}
          </p>
        ) : null}
        <ErrorText id="post-cover" message={error} />
      </div>
      <div className="button-row">
        <Submit label={t('blog.admin.uploadCover')} />
      </div>
      {state.notice === 'coverSaved' ? (
        <p role="status" className="notice">
          {t('blog.admin.coverSaved')}
        </p>
      ) : null}
    </form>
  );
}

/**
 * Takes the photo off, so the branded cover is used again. It stays on the page after the photo
 * is gone, to say so.
 */
export function RemoveBlogCoverForm(props: {
  readonly locale: Locale;
  readonly postId: string;
  readonly hasPhoto: boolean;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(removeBlogCoverAction, initial);
  return (
    <form action={action} className="stack" aria-label={t('blog.admin.removeCover')}>
      <input type="hidden" name="locale" value={props.locale} />
      <input type="hidden" name="postId" value={props.postId} />
      <FormAlert
        message={state.errors === undefined ? undefined : Object.values(state.errors).join(' ')}
      />
      {props.hasPhoto ? (
        <div className="button-row">
          <Submit label={t('blog.admin.removeCover')} />
        </div>
      ) : null}
      {state.notice === 'coverRemoved' && !props.hasPhoto ? (
        <p role="status" className="notice">
          {t('blog.admin.coverRemoved')}
        </p>
      ) : null}
    </form>
  );
}

export function DeleteBlogPostForm(props: { readonly locale: Locale; readonly postId: string }) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(deleteBlogPostAction, initial);
  return (
    <form action={action} className="stack" aria-label={t('blog.admin.delete')}>
      <input type="hidden" name="locale" value={props.locale} />
      <input type="hidden" name="postId" value={props.postId} />
      <label className="checkbox">
        <input type="checkbox" name="confirm" value="yes" />
        {t('blog.admin.deleteCheck')}
      </label>
      <ErrorText id="confirm" message={state.errors?.confirm} />
      <div className="button-row">
        <Submit label={t('blog.admin.delete')} tone="danger" />
      </div>
    </form>
  );
}
