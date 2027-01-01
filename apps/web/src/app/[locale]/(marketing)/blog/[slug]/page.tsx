import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createTranslator } from '@thp/i18n';
import { BlogArticle, BlogList } from '../../../../../components/blog-views.tsx';
import { JsonLd } from '../../../../../components/json-ld.tsx';
import { MarketingShell } from '../../../../../components/marketing-shell.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { articleData, blogPostMetadata } from '../../../../../server/blog.ts';
import { printableFor } from '../../../../../server/reading.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';
import '../blog.css';
import '../reading.css';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; slug: string }> };

async function load(props: Props) {
  const locale = await localeFrom(props);
  const { slug } = await props.params;
  const page = await getAppContainer().blog.getPublished.execute({ locale, slug });
  return { locale, page: page.ok ? page.value : null };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { page } = await load(props);
  if (page === null) return {};
  return blogPostMetadata(getAppContainer().appUrl, page, page.alternates);
}

/** One published post, with related posts below it. Drafts are never found here. */
export default async function BlogPostPage(props: Props) {
  const { locale, page } = await load(props);
  if (page === null) notFound();
  const t = createTranslator(locale);
  const resources = await getAppContainer().blog.listPublished.execute({
    locale,
    kind: 'resource',
  });
  return (
    <MarketingShell locale={locale} path="/blog">
      <JsonLd data={articleData(getAppContainer().appUrl, page)} />
      <BlogArticle
        locale={locale}
        post={page.post}
        translation={page.translation}
        printable={printableFor(page.post, resources.ok ? resources.value : [])}
      />
      {page.related.length === 0 ? null : (
        <section className="m-section" aria-labelledby="related-posts">
          <h2 id="related-posts">{t('blog.related')}</h2>
          <BlogList locale={locale} items={page.related} level="h3" />
        </section>
      )}
    </MarketingShell>
  );
}
