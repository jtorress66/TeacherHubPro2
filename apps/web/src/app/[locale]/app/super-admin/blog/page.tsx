import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import {
  aiEstimateForAutoPost,
  isLanguage,
  isWaitingForReview,
  type BlogPost,
  type BlogTopic,
  type JobId,
  type User,
} from '@thp/domain';
import { createTranslator, localeInfo, type Locale } from '@thp/i18n';
import {
  BlogJobWait,
  DraftTopicForm,
  OwnTopicForm,
  SuggestTopicsForm,
} from '../../../../../components/blog-ai-forms.tsx';
import { NewBlogPostForm } from '../../../../../components/blog-forms.tsx';
import { BlogPlanForm, FillNowForm } from '../../../../../components/blog-plan-forms.tsx';
import { BlogDraftsProgress } from '../../../../../components/blog-drafts-progress.tsx';
import {
  aiCostLabel,
  hourLabel,
  publishSlotLabel,
} from '../../../../../server/blog-plan-display.ts';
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

/** A post's title in the page's language when it has one, else in the first language written. */
const titleOf = (post: BlogPost, locale: Locale) =>
  post.translations.find((t) => t.locale === locale) ?? post.translations[0];

/** A link to a post in the editor, named by its title. */
function PostLink(props: { readonly locale: Locale; readonly post: BlogPost }) {
  const first = titleOf(props.post, props.locale);
  return (
    <Link
      href={`/${props.locale}/app/super-admin/blog/${props.post.id}?version=${first?.locale ?? props.locale}`}
    >
      {first?.title ?? props.post.id}
    </Link>
  );
}

/** Which public page each group of posts goes to, in the order the editor shows them. */
const groups = [
  { kind: 'article', name: 'blog.admin.articles', hint: 'blog.admin.articlesHint' },
  { kind: 'resource', name: 'blog.admin.resources', hint: 'blog.admin.resourcesHint' },
] as const;

/**
 * Posts split into blog posts and free resources, each group under a heading that says which
 * public page it goes to and how many it holds.
 */
function PostGroups(props: {
  readonly locale: Locale;
  readonly id: string;
  readonly heading: 'h3' | 'h4';
  readonly posts: readonly BlogPost[];
  readonly renderPost: (post: BlogPost) => ReactNode;
}) {
  const t = createTranslator(props.locale);
  const Heading = props.heading;
  return (
    <>
      {groups.map((group) => {
        const posts = props.posts.filter((post) => post.kind === group.kind);
        const headingId = `${props.id}-${group.kind}`;
        return (
          <section key={group.kind} className="stack" aria-labelledby={headingId}>
            <Heading id={headingId}>
              {t('blog.admin.groupCount', { group: t(group.name), count: posts.length })}
            </Heading>
            <p className="hint">{t(group.hint)}</p>
            {posts.length === 0 ? (
              <p className="muted">{t('blog.admin.groupNone')}</p>
            ) : (
              <ul className="list" aria-label={t(group.name)}>
                {posts.map((post) => (
                  <li key={post.id}>{props.renderPost(post)}</li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </>
  );
}

/** The content plan, the assistant's drafts waiting for review, and what goes out when. */
async function ContentPlan(props: {
  readonly locale: Locale;
  readonly actor: User;
  readonly posts: readonly BlogPost[];
}) {
  const { locale, posts } = props;
  const t = createTranslator(locale);
  const page = await getAppContainer().blog.getPlan.execute({ actor: props.actor });
  if (!page.ok) return null;
  const { plan, fillPending, writing, budgetTooLow } = page.value;
  const waiting = posts.filter(isWaitingForReview);
  const scheduled = posts
    .flatMap((post) => (post.scheduledFor === null ? [] : [{ post, at: post.scheduledFor }]))
    .sort((a, b) => a.at.getTime() - b.at.getTime());
  return (
    <section className="card stack" aria-labelledby="plan-heading">
      <h2 id="plan-heading">{t('blog.plan.title')}</h2>
      <p className="muted">{t('blog.plan.intro')}</p>
      <BlogPlanForm
        locale={locale}
        plan={plan}
        hours={Array.from({ length: 24 }, (_, hour) => hourLabel(hour, locale))}
        cost={aiCostLabel(aiEstimateForAutoPost(plan), locale)}
      />
      {plan.enabled ? <FillNowForm locale={locale} /> : null}
      {budgetTooLow ? (
        <p role="alert" className="alert">
          {t('blog.plan.budgetTooLow')}
        </p>
      ) : null}
      <section className="stack" aria-labelledby="waiting-heading">
        <h3 id="waiting-heading">{t('blog.plan.waitingTitle')}</h3>
        <BlogDraftsProgress locale={locale} fillPending={fillPending} writing={writing} />
        {waiting.length === 0 ? (
          <p className="muted">{t('blog.plan.waitingNone')}</p>
        ) : (
          <PostGroups
            locale={locale}
            id="waiting"
            heading="h4"
            posts={waiting}
            renderPost={(post) => (
              <>
                <PostLink locale={locale} post={post} />{' '}
                <span className="hint">{t(`blog.categories.${post.category}`)}</span>
              </>
            )}
          />
        )}
      </section>
      <section className="stack" aria-labelledby="schedule-heading">
        <h3 id="schedule-heading">{t('blog.plan.scheduleTitle')}</h3>
        {scheduled.length === 0 ? (
          <p className="muted">{t('blog.plan.scheduleNone')}</p>
        ) : (
          <ul className="list">
            {scheduled.map(({ post, at }) => (
              <li key={post.id}>
                <strong>{publishSlotLabel(at, locale)}</strong> ·{' '}
                <PostLink locale={locale} post={post} />
                {post.kind === 'resource' ? (
                  <span className="badge">{t('blog.kinds.resource')}</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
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
  return (
    <section className="stack">
      <h1>{t('blog.admin.title')}</h1>
      <SuperAdminNav locale={locale} />
      <p className="muted">{t('blog.admin.intro')}</p>
      <ContentPlan locale={locale} actor={user} posts={posts.value} />
      <AiHelp
        locale={locale}
        actor={user}
        topicsJob={search.topics}
        draftJob={search.draft}
        language={search.version}
      />
      <NewBlogPostForm locale={locale} />
      <section className="stack" aria-labelledby="all-posts-heading">
        <h2 id="all-posts-heading">{t('blog.admin.allPosts')}</h2>
        {posts.value.length === 0 ? (
          <p className="muted">{t('blog.admin.none')}</p>
        ) : (
          <PostGroups
            locale={locale}
            id="all-posts"
            heading="h3"
            posts={posts.value}
            renderPost={(post) => (
              <>
                <PostLink locale={locale} post={post} />{' '}
                <span className="hint">{t(`blog.categories.${post.category}`)}</span>{' '}
                {post.origin === 'assistant' ? (
                  <span className="badge">{t('blog.plan.assistantDraft')}</span>
                ) : null}{' '}
                {post.translations.map((translation) => (
                  <span key={translation.locale} className="badge">
                    {localeInfo[translation.locale].nativeName}:{' '}
                    {t(`blog.admin.status_${translation.status}`)}
                  </span>
                ))}
              </>
            )}
          />
        )}
      </section>
    </section>
  );
}
