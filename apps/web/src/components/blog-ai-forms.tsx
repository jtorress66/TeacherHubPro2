'use client';

import { useActionState } from 'react';
import { blogCategories, type BlogTopic, type Language } from '@thp/domain';
import { createTranslator, localeInfo, locales, type Locale } from '@thp/i18n';
import {
  draftBlogPostAction,
  suggestBlogTopicsAction,
  translateBlogPostAction,
  type BlogAiState,
} from '../app/_lib/blog-ai-actions.ts';
import { Select, TextArea } from './form-fields.tsx';
import { Field, FormAlert, Submit } from './forms.tsx';
import { JobProgress } from './job-progress.tsx';

const initial: BlogAiState = {};

const languageOptions = locales.map((l) => ({ id: l, name: localeInfo[l].nativeName }));

/** "Suggest topics", in a chosen language. */
export function SuggestTopicsForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(suggestBlogTopicsAction, initial);
  return (
    <form action={action} className="stack" aria-label={t('blog.ai.suggest')}>
      <input type="hidden" name="locale" value={locale} />
      <FormAlert message={state.errors?.form} />
      <Select
        id="topics-language"
        name="language"
        label={t('blog.admin.language')}
        options={languageOptions}
        defaultValue={locale}
      />
      <div className="button-row">
        <Submit label={t('blog.ai.suggest')} />
      </div>
    </form>
  );
}

/** One suggested topic, with "Draft this post". */
export function DraftTopicForm(props: {
  readonly locale: Locale;
  readonly language: Language;
  readonly topic: BlogTopic;
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(draftBlogPostAction, initial);
  return (
    <form action={action} className="stack" aria-label={props.topic.title}>
      <input type="hidden" name="locale" value={props.locale} />
      <input type="hidden" name="language" value={props.language} />
      <input type="hidden" name="title" value={props.topic.title} />
      <input type="hidden" name="angle" value={props.topic.angle} />
      <input type="hidden" name="category" value={props.topic.category} />
      <FormAlert message={state.errors?.form} />
      <div className="button-row">
        <Submit label={t('blog.ai.draftThis')} />
      </div>
    </form>
  );
}

/** "Draft a post on your own topic": a title, what it covers, a category and a language. */
export function OwnTopicForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(draftBlogPostAction, initial);
  return (
    <form action={action} className="stack" aria-label={t('blog.ai.ownTopic')} noValidate>
      <h3>{t('blog.ai.ownTopic')}</h3>
      <input type="hidden" name="locale" value={locale} />
      <FormAlert message={state.errors?.form} />
      <Field id="own-title" name="title" label={t('blog.admin.postTitle')} required />
      <TextArea id="own-angle" name="angle" label={t('blog.ai.angle')} rows={2} />
      <Select
        id="own-category"
        name="category"
        label={t('blog.admin.category')}
        options={blogCategories.map((c) => ({ id: c, name: t(`blog.categories.${c}`) }))}
      />
      <Select
        id="own-language"
        name="language"
        label={t('blog.admin.language')}
        options={languageOptions}
        defaultValue={locale}
      />
      <div className="button-row">
        <Submit label={t('blog.ai.draft')} />
      </div>
    </form>
  );
}

/** "Translate with AI": the languages not yet published, drafted from this version. */
export function TranslateForm(props: {
  readonly locale: Locale;
  readonly postId: string;
  readonly from: Language;
  readonly targets: readonly Language[];
}) {
  const t = createTranslator(props.locale);
  const [state, action] = useActionState(translateBlogPostAction, initial);
  if (props.targets.length === 0) {
    return <p className="muted">{t('blog.ai.nothingToTranslate')}</p>;
  }
  return (
    <form action={action} className="stack" aria-label={t('blog.ai.translateTitle')}>
      <input type="hidden" name="locale" value={props.locale} />
      <input type="hidden" name="postId" value={props.postId} />
      <input type="hidden" name="language" value={props.from} />
      <FormAlert message={state.errors?.form} />
      <fieldset className="stack">
        <legend>{t('blog.admin.languages')}</legend>
        {props.targets.map((language) => (
          <label key={language} className="checkbox">
            <input type="checkbox" name="to" value={language} />
            {localeInfo[language].nativeName}
          </label>
        ))}
      </fieldset>
      <div className="button-row">
        <Submit label={t('blog.ai.translate')} />
      </div>
    </form>
  );
}

/** Waits for a blog AI job; the page then shows what it made. */
export function BlogJobWait(props: {
  readonly locale: Locale;
  readonly jobId: string;
  readonly working: string;
  readonly retryHref: string;
}) {
  const t = createTranslator(props.locale);
  return (
    <JobProgress
      locale={props.locale}
      jobId={props.jobId}
      retryHref={props.retryHref}
      intervalMs={2500}
      labels={{
        working: props.working,
        failed: t('blog.ai.failed'),
        tryAgain: t('blog.ai.tryAgain'),
        open: t('blog.ai.open'),
      }}
    />
  );
}
