import type { Metadata } from 'next';
import { createTranslator } from '@thp/i18n';
import { BlogList } from '../../../../components/blog-views.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import { Faq, PageIntro } from '../../../../components/marketing-sections.tsx';
import { getAppContainer } from '../../../../container.ts';
import { marketingMetadata } from '../../../../server/marketing-metadata.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';
import '../blog/blog.css';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const locale = await localeFrom(props);
  return marketingMetadata(
    locale,
    '/resources',
    'blog.resources.metaTitle',
    'blog.resources.metaDescription',
  );
}

/** Free resources: printable checklists, templates and guides in the page's language. */
export default async function ResourcesPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const items = await getAppContainer().blog.listPublished.execute({ locale, kind: 'resource' });
  return (
    <MarketingShell locale={locale} path="/resources">
      <PageIntro title={t('blog.resources.title')} intro={t('blog.resources.intro')} />
      <section className="m-section" aria-label={t('blog.resources.title')}>
        <BlogList
          locale={locale}
          items={items.ok ? items.value : []}
          level="h2"
          empty={t('blog.resources.empty')}
        />
      </section>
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
