import type { Metadata } from 'next';
import { createTranslator } from '@thp/i18n';
import { BlogList } from '../../../../components/blog-views.tsx';
import { EducatorInvite } from '../../../../components/reading.tsx';
import { FreeToolList } from '../../../../components/free-tool-list.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import { Faq, PageIntro } from '../../../../components/marketing-sections.tsx';
import { getAppContainer } from '../../../../container.ts';
import { marketingMetadata } from '../../../../server/marketing-metadata.ts';
import { byTopic } from '../../../../server/reading.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';
import '../blog/blog.css';
import '../blog/reading.css';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const locale = await localeFrom(props);
  return marketingMetadata(
    locale,
    '/resources',
    'blog.resources.metaTitle',
    'blog.resources.metaDescription',
  );
}

/** Free resources by topic, in the page's language: open to everyone, with nothing to sign up for. */
export default async function ResourcesPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const items = await getAppContainer().blog.listPublished.execute({ locale, kind: 'resource' });
  const topics = byTopic(items.ok ? items.value : []);
  return (
    <MarketingShell locale={locale} path="/resources">
      <PageIntro title={t('blog.resources.title')} intro={t('blog.resources.intro')} />
      <section className="m-section" aria-label={t('blog.resources.title')}>
        {topics.length === 0 ? (
          <BlogList locale={locale} items={[]} level="h2" empty={t('blog.resources.empty')} />
        ) : (
          <>
            <p className="reading-note">{t('reading.freeNote')}</p>
            <nav aria-label={t('reading.topicsLabel')} className="blog-topics">
              <ul>
                {topics.map(({ category }) => (
                  <li key={category}>
                    <a href={`#${category}`}>{t(`blog.categories.${category}`)}</a>
                  </li>
                ))}
              </ul>
            </nav>
            {topics.map((topic) => (
              <section
                key={topic.category}
                id={topic.category}
                className="reading-topic"
                aria-labelledby={`topic-${topic.category}`}
              >
                <h2 id={`topic-${topic.category}`}>{t(`blog.categories.${topic.category}`)}</h2>
                <BlogList locale={locale} items={topic.items} level="h3" />
              </section>
            ))}
          </>
        )}
      </section>
      <section className="m-section" aria-labelledby="resource-tools">
        <h2 id="resource-tools">{t('marketing.freeTools.title')}</h2>
        <p className="tagline">{t('marketing.freeTools.intro')}</p>
        <FreeToolList locale={locale} level="h3" />
      </section>
      <EducatorInvite locale={locale} />
      <Faq
        title={t('blog.resources.faqTitle')}
        items={(['1', '2', '3', '4', '5', '6', '7'] as const).map((n) => ({
          q: t(`blog.resources.faq${n}Q`),
          a: t(`blog.resources.faq${n}A`),
        }))}
      />
    </MarketingShell>
  );
}
