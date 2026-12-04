import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLanguage, type BlogPostId, type JobId } from '@thp/domain';
import { createTranslator, localeInfo, locales } from '@thp/i18n';
import {
  BlogCoverForm,
  RemoveBlogCoverForm,
  BlogPublishForm,
  BlogTranslationForm,
  DeleteBlogPostForm,
} from '../../../../../../components/blog-forms.tsx';
import { BlogJobWait, TranslateForm } from '../../../../../../components/blog-ai-forms.tsx';
import { BlogScheduleForm } from '../../../../../../components/blog-plan-forms.tsx';
import { publishSlotLabel } from '../../../../../../server/blog-plan-display.ts';
import { draftFailureMessage } from '../../../../../../server/planner-messages.ts';
import { SuperAdminNav } from '../../../../../../components/super-admin-nav.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { blogBrandedCoverPath, blogCoverPath, postPath } from '../../../../../../server/blog.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; postId: string }>;
  readonly searchParams: Promise<{ version?: string; translate?: string }>;
};

/**
 * One post's editor: a tab per language (written or not), the chosen language's text with
 * Publish or Unpublish, the cover image, Preview, and Delete.
 */
export default async function BlogEditorPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale, { needsAccess: false });
  const { postId } = await props.params;
  const post = await getAppContainer().blog.getForEditor.execute({
    actor: user,
    postId: postId as BlogPostId,
  });
  if (!post.ok) notFound();
  const { version: lang, translate } = await props.searchParams;
  const language = isLanguage(lang) ? lang : (post.value.translations[0]?.locale ?? locale);
  const translation = post.value.translations.find((tr) => tr.locale === language) ?? null;
  const base = `/${locale}/app/super-admin/blog/${post.value.id}`;
  const translateJob =
    translate === undefined
      ? null
      : await getAppContainer().getJob.execute({ actor: user, jobId: translate as JobId });
  const job = translateJob?.ok === true ? translateJob.value : null;
  const targets = locales.filter(
    (l) =>
      l !== language &&
      post.value.translations.find((tr) => tr.locale === l)?.status !== 'published',
  );

  return (
    <section className="stack">
      <h1>{translation?.title ?? t('blog.admin.newPost')}</h1>
      <SuperAdminNav locale={locale} />
      <p>
        <Link href={`/${locale}/app/super-admin/blog`}>{t('blog.admin.title')}</Link>
      </p>
      <nav aria-label={t('blog.admin.languages')} className="button-row">
        {locales.map((l) => {
          const version = post.value.translations.find((tr) => tr.locale === l);
          const state =
            version === undefined
              ? t('blog.admin.missing')
              : t(`blog.admin.status_${version.status}`);
          return (
            <Link
              key={l}
              href={`${base}?version=${l}`}
              aria-current={l === language ? 'page' : undefined}
              className={l === language ? 'button' : 'button quiet'}
            >
              {localeInfo[l].nativeName} ({state})
            </Link>
          );
        })}
      </nav>
      <h2>{t('blog.admin.write', { language: localeInfo[language].nativeName })}</h2>
      <BlogTranslationForm
        key={language}
        locale={locale}
        post={post.value}
        language={language}
        translation={translation}
      />
      {translation === null ? null : (
        <section className="card stack" aria-label={t('blog.admin.publish')}>
          <p>
            <Link href={`${base}/preview?version=${language}`}>{t('blog.admin.preview')}</Link>
            {translation.status === 'published' ? (
              <>
                {' · '}
                <Link href={postPath(post.value.kind, language, translation.slug)}>
                  {t('blog.admin.view')}
                </Link>
              </>
            ) : null}
          </p>
          <BlogPublishForm
            key={language}
            locale={locale}
            postId={post.value.id}
            language={language}
            published={translation.status === 'published'}
          />
          {translation.status === 'published' && post.value.scheduledFor === null ? null : (
            <BlogScheduleForm
              key={`schedule-${language}`}
              locale={locale}
              postId={post.value.id}
              language={language}
              scheduledFor={
                post.value.scheduledFor === null
                  ? null
                  : publishSlotLabel(post.value.scheduledFor, locale)
              }
            />
          )}
        </section>
      )}
      {translation === null ? null : (
        <section className="card stack" aria-labelledby="translate-heading">
          <h2 id="translate-heading">{t('blog.ai.translateTitle')}</h2>
          <p className="muted">{t('blog.ai.translateIntro')}</p>
          {job === null ? null : job.status === 'completed' ? (
            <p role="status" className="notice">
              {t('blog.ai.translated')}
            </p>
          ) : job.status === 'failed' ? (
            <p role="alert" className="alert">
              {draftFailureMessage(job.error, locale)}
            </p>
          ) : (
            <BlogJobWait
              locale={locale}
              jobId={job.id}
              working={t('blog.ai.translating')}
              retryHref={`${base}?version=${language}`}
            />
          )}
          <TranslateForm locale={locale} postId={post.value.id} from={language} targets={targets} />
        </section>
      )}
      <section className="card stack" aria-label={t('blog.admin.cover')}>
        {post.value.coverKey !== null ? (
          <img
            src={blogCoverPath(post.value.id)}
            alt={translation?.coverAlt ?? ''}
            width={480}
            height={252}
            className="blog-editor-cover"
          />
        ) : translation === null ? null : (
          <>
            <img
              src={blogBrandedCoverPath(post.value.id, language)}
              alt=""
              width={480}
              height={252}
              className="blog-editor-cover"
            />
            <p className="hint">{t('blog.admin.brandedCover')}</p>
          </>
        )}
        <BlogCoverForm locale={locale} postId={post.value.id} />
        <RemoveBlogCoverForm
          locale={locale}
          postId={post.value.id}
          hasPhoto={post.value.coverKey !== null}
        />
      </section>
      <section className="card stack" aria-label={t('blog.admin.delete')}>
        <DeleteBlogPostForm locale={locale} postId={post.value.id} />
      </section>
    </section>
  );
}
