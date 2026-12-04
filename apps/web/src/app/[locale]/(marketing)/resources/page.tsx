import type { Metadata } from 'next';
import { createTranslator } from '@thp/i18n';
import { BlogList } from '../../../../components/blog-views.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import { PageIntro } from '../../../../components/marketing-sections.tsx';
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
    </MarketingShell>
  );
}
