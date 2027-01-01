import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createTranslator } from '@thp/i18n';
import { BlogArticle, BlogList } from '../../../../../components/blog-views.tsx';
import { JsonLd } from '../../../../../components/json-ld.tsx';
import { MarketingShell } from '../../../../../components/marketing-shell.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { articleData, blogPostMetadata } from '../../../../../server/blog.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';
import '../../blog/blog.css';
import '../../blog/reading.css';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; slug: string }> };

async function load(props: Props) {
  const locale = await localeFrom(props);
  const { slug } = await props.params;
  const page = await getAppContainer().blog.getPublished.execute({
    locale,
    slug,
    kind: 'resource',
  });
  return { locale, page: page.ok ? page.value : null };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { page } = await load(props);
  if (page === null) return {};
  return blogPostMetadata(getAppContainer().appUrl, page, page.alternates);
}

/** One published free resource, ready to print, with other resources below it. */
export default async function ResourcePage(props: Props) {
  const { locale, page } = await load(props);
  if (page === null) notFound();
  const t = createTranslator(locale);
  return (
    <MarketingShell locale={locale} path="/resources">
      <JsonLd data={articleData(getAppContainer().appUrl, page)} />
      <BlogArticle locale={locale} post={page.post} translation={page.translation} />
      {page.related.length === 0 ? null : (
        <section className="m-section no-print" aria-labelledby="related-resources">
          <h2 id="related-resources">{t('blog.resources.more')}</h2>
          <BlogList locale={locale} items={page.related} level="h3" />
        </section>
      )}
    </MarketingShell>
  );
}
