import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isBlogCategory } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { BlogList, BlogTopics } from '../../../../../../components/blog-views.tsx';
import { MarketingShell } from '../../../../../../components/marketing-shell.tsx';
import { PageIntro } from '../../../../../../components/marketing-sections.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { pageMetadata } from '../../../../../../server/marketing-pages.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';
import '../../blog.css';
import '../../reading.css';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; category: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const locale = await localeFrom(props);
  const { category } = await props.params;
  if (!isBlogCategory(category)) return {};
  const t = createTranslator(locale);
  return pageMetadata(
    getAppContainer().appUrl,
    locale,
    `/blog/topic/${category}`,
    `${t(`blog.categories.${category}`)} · TeacherHubPro ${t('blog.title')}`,
    t('blog.metaDescription'),
  );
}

/** The blog's posts on one topic. */
export default async function BlogTopicPage(props: Props) {
  const locale = await localeFrom(props);
  const { category } = await props.params;
  if (!isBlogCategory(category)) notFound();
  const t = createTranslator(locale);
  const items = await getAppContainer().blog.listPublished.execute({ locale, category });
  return (
    <MarketingShell locale={locale} path={`/blog/topic/${category}`}>
      <PageIntro title={t(`blog.categories.${category}`)} intro={t('blog.intro')} />
      <section className="m-section" aria-label={t(`blog.categories.${category}`)}>
        <BlogTopics locale={locale} current={category} />
        <BlogList locale={locale} items={items.ok ? items.value : []} level="h2" />
      </section>
    </MarketingShell>
  );
}
