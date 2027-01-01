import type { Metadata } from 'next';
import { createTranslator } from '@thp/i18n';
import { BlogFollow } from '../../../../components/blog-follow.tsx';
import { BlogHeader } from '../../../../components/blog-header.tsx';
import { BlogList, BlogTopics } from '../../../../components/blog-views.tsx';
import { EducatorInvite, FreeBand, NewestArticle } from '../../../../components/reading.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import { Faq } from '../../../../components/marketing-sections.tsx';
import { getAppContainer } from '../../../../container.ts';
import { blogFeedUrl } from '../../../../server/blog.ts';
import { marketingMetadata } from '../../../../server/marketing-metadata.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';
import './blog.css';
import './reading.css';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const locale = await localeFrom(props);
  const metadata = marketingMetadata(locale, '/blog', 'blog.metaTitle', 'blog.metaDescription');
  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      types: { 'application/rss+xml': `/${locale}/blog/rss.xml` },
    },
  };
}

/** The articles before the free printables and tools; the rest come after. */
const firstCards = 6;

/** The blog: every published post in the page's language, newest first. */
export default async function BlogPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const app = getAppContainer();
  const published = await app.blog.listPublished.execute({ locale });
  const items = published.ok ? published.value : [];
  const [newest, ...others] = items;
  return (
    <MarketingShell locale={locale} path="/blog">
      <BlogHeader locale={locale} />
      <section className="m-section" aria-label={t('blog.all')}>
        <BlogTopics locale={locale} current={null} />
        {newest === undefined ? (
          <BlogList locale={locale} items={[]} level="h2" />
        ) : (
          <NewestArticle locale={locale} item={newest} />
        )}
        {others.length === 0 ? null : (
          <BlogList locale={locale} items={others.slice(0, firstCards)} level="h2" />
        )}
      </section>
      <FreeBand locale={locale} />
      {others.length <= firstCards ? null : (
        <section className="m-section" aria-label={t('blog.related')}>
          <BlogList locale={locale} items={others.slice(firstCards)} level="h2" />
        </section>
      )}
      <EducatorInvite locale={locale} />
      <Faq
        title={t('blog.faqTitle')}
        items={(['1', '2', '3', '4', '5', '6'] as const).map((n) => ({
          q: t(`blog.faq${n}Q`),
          a: t(`blog.faq${n}A`),
        }))}
      />
      <BlogFollow locale={locale} feedUrl={blogFeedUrl(app.appUrl, locale)} />
    </MarketingShell>
  );
}
