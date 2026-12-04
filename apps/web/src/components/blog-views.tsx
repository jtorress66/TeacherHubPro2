import Link from 'next/link';
import {
  blogCategories,
  businessTimeZone,
  readingMinutes,
  type BlogCategory,
  type BlogPost,
  type BlogTranslation,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import type { PublishedPostItem } from '@thp/application';
import { blogPath, postCoverPath } from '../server/blog.ts';
import { Markdown } from './markdown.tsx';

const dateOf = (date: Date | null, locale: Locale): string | null =>
  date === null
    ? null
    : new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: businessTimeZone }).format(
        date,
      );

/** The topics as links: all posts, then each category. */
export function BlogTopics(props: {
  readonly locale: Locale;
  readonly current: BlogCategory | null;
}) {
  const t = createTranslator(props.locale);
  const base = `/${props.locale}/blog`;
  return (
    <nav aria-label={t('blog.topics')} className="blog-topics">
      <ul>
        <li>
          <Link href={base} aria-current={props.current === null ? 'page' : undefined}>
            {t('blog.all')}
          </Link>
        </li>
        {blogCategories.map((category) => (
          <li key={category}>
            <Link
              href={`${base}/topic/${category}`}
              aria-current={props.current === category ? 'page' : undefined}
            >
              {t(`blog.categories.${category}`)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Posts as cards, each with its cover, topic, title, description and reading time. */
export function BlogList(props: {
  readonly locale: Locale;
  readonly items: readonly PublishedPostItem[];
  readonly level: 'h2' | 'h3';
}) {
  const t = createTranslator(props.locale);
  const Heading = props.level;
  if (props.items.length === 0) return <p className="muted">{t('blog.empty')}</p>;
  return (
    <ul className="m-grid blog-list">
      {props.items.map(({ post, translation }) => (
        <li key={post.id} className="card m-card blog-card">
          {/* The description of the picture is in the post; here it only decorates the link. */}
          <img
            src={postCoverPath(post, props.locale)}
            alt=""
            width={640}
            height={360}
            loading="lazy"
          />
          <p className="blog-kicker">{t(`blog.categories.${post.category}`)}</p>
          <Heading>
            <Link href={blogPath(props.locale, translation.slug)}>{translation.title}</Link>
          </Heading>
          <p>{translation.description}</p>
          <p className="hint">
            {dateOf(translation.publishedAt, props.locale)} ·{' '}
            {t('blog.minutes', { minutes: readingMinutes(translation.body, props.locale) })}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** A post as readers see it: title, byline, cover, the article, and an invitation to try the app. */
export function BlogArticle(props: {
  readonly locale: Locale;
  readonly post: BlogPost;
  readonly translation: BlogTranslation;
}) {
  const { post, translation, locale } = props;
  const t = createTranslator(locale);
  const date = dateOf(translation.publishedAt, locale);
  return (
    <article className="m-section blog-article">
      <p className="blog-kicker">
        <Link href={`/${locale}/blog/topic/${post.category}`}>
          {t(`blog.categories.${post.category}`)}
        </Link>
      </p>
      <h1>{translation.title}</h1>
      <p className="hint">
        {t('blog.by', { author: post.author })}
        {date === null ? null : ` · ${date}`} ·{' '}
        {t('blog.minutes', { minutes: readingMinutes(translation.body, locale) })}
      </p>
      {/* A branded cover repeats the title above it, so screen readers skip it. */}
      <img
        className="blog-cover"
        src={postCoverPath(post, translation.locale)}
        alt={post.coverKey === null ? '' : translation.coverAlt}
        width={1200}
        height={630}
      />
      <Markdown source={translation.body} locale={locale} variant="article" />
      <aside className="m-cta card" aria-labelledby="blog-cta">
        <h2 id="blog-cta">{t('marketing.landing.ctaTitle')}</h2>
        <p className="actions">
          <Link href={`/${locale}/signup`} className="button accent large">
            {t('marketing.nav.startTrial')}
          </Link>
          <Link href={`/${locale}/demo`}>{t('marketing.nav.demo')}</Link>
        </p>
      </aside>
    </article>
  );
}
