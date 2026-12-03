import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { isLanguage, type BlogTopic, type JobId, type User } from '@thp/domain';
import { createTranslator, localeInfo, type Locale } from '@thp/i18n';
import {
  BlogJobWait,
  DraftTopicForm,
  OwnTopicForm,
  SuggestTopicsForm,
} from '../../../../../components/blog-ai-forms.tsx';
import { NewBlogPostForm } from '../../../../../components/blog-forms.tsx';
import { SuperAdminNav } from '../../../../../components/super-admin-nav.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { draftFailureMessage } from '../../../../../server/planner-messages.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

type Props = LocaleParams & {
  readonly searchParams: Promise<{ topics?: string; draft?: string; version?: string }>;
};

/** A blog AI job of the super admin's own, or null when it is not theirs or not found. */
async function ownJob(actor: User, jobId: string | undefined) {
  if (jobId === undefined) return null;
  const job = await getAppContainer().getJob.execute({ actor, jobId: jobId as JobId });
  return job.ok ? job.value : null;
}

const running = (job: { readonly status: string } | null) =>
  job !== null && job.status !== 'completed' && job.status !== 'failed';

/** The AI help: suggested topics (once the job is done), a draft being written, and the forms. */
async function AiHelp(props: {
  readonly locale: Locale;
  readonly actor: User;
  readonly topicsJob: string | undefined;
  readonly draftJob: string | undefined;
  readonly language: string | undefined;
}) {
  const { locale, actor } = props;
  const t = createTranslator(locale);
  const base = `/${locale}/app/super-admin/blog`;
  const [topicsJob, draftJob] = await Promise.all([
    ownJob(actor, props.topicsJob),
    ownJob(actor, props.draftJob),
  ]);
  if (draftJob?.status === 'completed') {
    const made = draftJob.result as { postId?: string; locale?: string } | null;
    if (made?.postId !== undefined) {
      redirect(`${base}/${made.postId}?version=${made.locale ?? locale}`);
    }
  }
  const topics =
    topicsJob?.status === 'completed'
      ? ((topicsJob.result as { topics?: BlogTopic[] } | null)?.topics ?? [])
      : [];
  const language = isLanguage(props.language) ? props.language : locale;
  const failures = [topicsJob, draftJob].flatMap((job) =>
    job?.status === 'failed' ? [draftFailureMessage(job.error, locale)] : [],
  );

  return (
    <section className="card stack" aria-labelledby="blog-ai-heading">
      <h2 id="blog-ai-heading">{t('blog.ai.title')}</h2>
      <p className="muted">{t('blog.ai.intro')}</p>
      {draftJob !== null && running(draftJob) ? (
        <BlogJobWait
          locale={locale}
          jobId={draftJob.id}
          working={t('blog.ai.drafting')}
          retryHref={base}
        />
      ) : null}
      {topicsJob !== null && running(topicsJob) ? (
        <BlogJobWait
          locale={locale}
          jobId={topicsJob.id}
          working={t('blog.ai.suggesting')}
          retryHref={base}
        />
      ) : null}
      {failures.map((message) => (
        <p key={message} role="alert" className="alert">
          {message}
        </p>
      ))}
      {topics.length === 0 ? null : (
        <section className="stack" aria-labelledby="topics-heading">
          <h3 id="topics-heading">
            {t('blog.ai.topicsTitle')} ({localeInfo[language].nativeName})
          </h3>
          <ul className="list">
            {topics.map((topic) => (
              <li key={topic.title} className="stack">
                <strong>{topic.title}</strong>
                <span className="hint">
                  {t(`blog.categories.${topic.category}`)} · {topic.angle}
                </span>
                <DraftTopicForm locale={locale} language={language} topic={topic} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <SuggestTopicsForm locale={locale} />
      <OwnTopicForm locale={locale} />
    </section>
  );
}

/** Every blog post, drafts included, with each language's state; the AI help; a new post. */
export default async function BlogPostsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale, { needsAccess: false });
  const posts = await getAppContainer().blog.listForEditors.execute({ actor: user });
  if (!posts.ok) notFound();
  const search = await props.searchParams;
  const base = `/${locale}/app/super-admin/blog`;

  return (
    <section className="stack">
      <h1>{t('blog.admin.title')}</h1>
      <SuperAdminNav locale={locale} />
      <p className="muted">{t('blog.admin.intro')}</p>
      <AiHelp
        locale={locale}
        actor={user}
        topicsJob={search.topics}
        draftJob={search.draft}
        language={search.version}
      />
      <NewBlogPostForm locale={locale} />
      {posts.value.length === 0 ? (
        <p className="muted">{t('blog.admin.none')}</p>
      ) : (
        <ul className="list" aria-label={t('blog.admin.title')}>
          {posts.value.map((post) => {
            // The title in the page's language when there is one, else the first written.
            const first =
              post.translations.find((tr) => tr.locale === locale) ?? post.translations[0];
            return (
              <li key={post.id}>
                <Link href={`${base}/${post.id}?version=${first?.locale ?? locale}`}>
                  {first?.title ?? post.id}
                </Link>{' '}
                <span className="hint">{t(`blog.categories.${post.category}`)}</span>{' '}
                {post.translations.map((translation) => (
                  <span key={translation.locale} className="badge">
                    {localeInfo[translation.locale].nativeName}:{' '}
                    {t(`blog.admin.status_${translation.status}`)}
                  </span>
                ))}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
