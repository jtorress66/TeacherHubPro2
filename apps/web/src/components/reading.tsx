import Link from 'next/link';
import type { PublishedPostItem } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';
import { founderPhoto } from '../server/about-page.ts';
import { postCoverPath, postPath } from '../server/blog.ts';
import type { ReadingSource } from '../server/reading.ts';

// What stands around the blog's posts: the newest one, a printable, sources, the author and an
// invitation. Everything is open: no account and no email address is ever asked for.

/** The newest article, large, with its picture beside it. */
export function NewestArticle(props: {
  readonly locale: Locale;
  readonly item: PublishedPostItem;
}) {
  const { locale, item } = props;
  const { post, translation } = item;
  const t = createTranslator(locale);
  return (
    <article className="reading-newest">
      <img src={postCoverPath(post, locale)} alt="" width={960} height={540} />
      <div>
        <p className="blog-kicker">
          {t('reading.newest')} · {t(`blog.categories.${post.category}`)}
        </p>
        <h2>
          <Link href={postPath(post.kind, locale, translation.slug)}>{translation.title}</Link>
        </h2>
        <p>{translation.description}</p>
      </div>
    </article>
  );
}

/** From the articles to the pages and tools a teacher can use today. */
export function FreeBand(props: {
  readonly locale: Locale;
  /** Left out on the tools' own page. */
  readonly tools?: boolean;
}) {
  const { locale, tools = true } = props;
  const t = createTranslator(locale);
  return (
    <section className="m-section" aria-labelledby="free-band">
      <div className="reading-band">
        <div>
          <h2 id="free-band">{t('reading.bandTitle')}</h2>
          <p>{t('reading.bandText')}</p>
        </div>
        <p className="reading-actions">
          <Link href={`/${locale}/resources`} className="button accent">
            {t('reading.bandPrint')}
          </Link>
          {tools ? (
            <Link href={`/${locale}/free-tools`} className="button secondary">
              {t('reading.bandTools')}
            </Link>
          ) : null}
        </p>
      </div>
    </section>
  );
}

/** Teachers, specialists and homeschool parents may review or write; nobody is named here. */
export function EducatorInvite({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="m-section" aria-labelledby="educator-invite">
      <div className="reading-invite">
        <h2 id="educator-invite">{t('reading.inviteTitle')}</h2>
        <p>{t('reading.inviteText')}</p>
        <p>
          <Link href={`/${locale}/contact`} className="button secondary">
            {t('reading.inviteCta')}
          </Link>
        </p>
      </div>
    </section>
  );
}

/** A free printable to go with the article. */
export function ArticlePrintable(props: {
  readonly locale: Locale;
  readonly item: PublishedPostItem;
}) {
  const { locale, item } = props;
  const t = createTranslator(locale);
  return (
    <section className="reading-printable no-print" aria-labelledby="article-printable">
      <img src={postCoverPath(item.post, locale)} alt="" width={320} height={180} loading="lazy" />
      <div>
        <h2 id="article-printable">{t('reading.printTitle')}</h2>
        <p>
          <Link href={postPath('resource', locale, item.translation.slug)}>
            {item.translation.title}
          </Link>
        </p>
        <p className="hint">{t('reading.printText')}</p>
      </div>
    </section>
  );
}

/** Research and official guides on the topic, each with who published it. */
export function ArticleSources(props: {
  readonly locale: Locale;
  readonly sources: readonly ReadingSource[];
}) {
  const t = createTranslator(props.locale);
  return (
    <section className="reading-sources" aria-labelledby="article-sources">
      <h2 id="article-sources">{t('reading.sourcesTitle')}</h2>
      <p className="hint">{t('reading.sourcesText')}</p>
      <ul>
        {props.sources.map(({ title, from, url }) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              {title}
            </a>
            <span>{from}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The founder in a few words, with the full biography one click away. */
export function AboutAuthor({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section className="reading-author no-print" aria-labelledby="article-author">
      <img
        src={founderPhoto.src}
        alt={t('reading.authorPhoto')}
        width={96}
        height={96}
        loading="lazy"
      />
      <div>
        <h2 id="article-author">{t('reading.authorTitle')}</h2>
        <p>{t('reading.authorBio')}</p>
        <p>
          <Link href={`/${locale}/about`}>{t('reading.authorLink')}</Link>
        </p>
      </div>
    </section>
  );
}
