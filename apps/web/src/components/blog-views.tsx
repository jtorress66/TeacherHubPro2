import Link from 'next/link';
import {
  blogCategories,
  businessTimeZone,
  imageCreditParts,
  parseInline,
  readingMinutes,
  type BlogCategory,
  type BlogPost,
  type BlogTranslation,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import type { PublishedPostItem } from '@thp/application';
import { postCoverPath, postPath } from '../server/blog.ts';
import { isByFounder, sourcesFor } from '../server/reading.ts';
import { Inlines, Markdown } from './markdown.tsx';
import { PrintButton } from './print-button.tsx';
import { AboutAuthor, ArticlePrintable, ArticleSources } from './reading.tsx';

/**
 * The cover's credit in the reader's language: "Photo by" or "Image by" (as typed in any
 * language) in their words, then the person and the photo site; any other credit as typed.
 */
function creditLine(typed: string, t: ReturnType<typeof createTranslator>): string {
  const { kind, credit } = imageCreditParts(typed);
  return kind === null
    ? credit
    : t(kind === 'photo' ? 'blog.credit.photo' : 'blog.credit.image', { credit });
}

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

/** Posts or free resources as cards: cover, topic, title, description and reading time. */
export function BlogList(props: {
  readonly locale: Locale;
  readonly items: readonly PublishedPostItem[];
  readonly level: 'h2' | 'h3';
  /** What to say when there is nothing yet; the blog's words by default. */
  readonly empty?: string;
}) {
  const t = createTranslator(props.locale);
  const Heading = props.level;
  if (props.items.length === 0) return <p className="muted">{props.empty ?? t('blog.empty')}</p>;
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
            <Link href={postPath(post.kind, props.locale, translation.slug)}>
              {translation.title}
            </Link>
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

/**
 * A post or free resource as readers see it: title, byline, cover (with its credit), the text,
 * and an invitation to try the app. A free resource can be printed or saved as a PDF.
 */
export function BlogArticle(props: {
  readonly locale: Locale;
  readonly post: BlogPost;
  readonly translation: BlogTranslation;
  /** A free printable to go with an article. */
  readonly printable?: PublishedPostItem | null;
}) {
  const { post, translation, locale } = props;
  const sources = sourcesFor(post);
  const t = createTranslator(locale);
  const date = dateOf(translation.publishedAt, locale);
  return (
    <article className="m-section blog-article">
      <p className="blog-kicker">
        {post.kind === 'resource' ? (
          `${t('blog.resources.kicker')} · ${t(`blog.categories.${post.category}`)}`
        ) : (
          <Link href={`/${locale}/blog/topic/${post.category}`}>
            {t(`blog.categories.${post.category}`)}
          </Link>
        )}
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
      {post.coverKey !== null && post.imageCredit !== '' ? (
        <p className="hint blog-credit">
          <Inlines
            items={parseInline(creditLine(post.imageCredit, t), { links: true })}
            blank={t('assistant.blank')}
          />
        </p>
      ) : null}
      {post.kind === 'resource' ? <PrintButton label={t('blog.resources.print')} /> : null}
      <Markdown source={translation.body} locale={locale} variant="article" />
      {props.printable == null ? null : <ArticlePrintable locale={locale} item={props.printable} />}
      {sources.length === 0 ? null : <ArticleSources locale={locale} sources={sources} />}
      {isByFounder(post) ? <AboutAuthor locale={locale} /> : null}
      <aside className="m-cta card no-print" aria-labelledby="blog-cta">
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
