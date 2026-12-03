import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLanguage, type BlogPostId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { BlogArticle } from '../../../../../../../components/blog-views.tsx';
import { getAppContainer } from '../../../../../../../container.ts';
import { requireUser } from '../../../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../../../locale-param.ts';
import '../../../../../(marketing)/blog/blog.css';

export const metadata: Metadata = { title: 'TeacherHubPro', robots: { index: false } };

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; postId: string }>;
  readonly searchParams: Promise<{ version?: string }>;
};

/** A language version as readers will see it, draft or not; for super admins only. */
export default async function BlogPreviewPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale, { needsAccess: false });
  const { postId } = await props.params;
  const post = await getAppContainer().blog.getForEditor.execute({
    actor: user,
    postId: postId as BlogPostId,
  });
  if (!post.ok) notFound();
  const { version: lang } = await props.searchParams;
  const translation = post.value.translations.find(
    (tr) => tr.locale === (isLanguage(lang) ? lang : locale),
  );
  if (translation === undefined) notFound();
  return (
    <section className="stack">
      <p className="notice">{t('blog.admin.previewNotice')}</p>
      <p>
        <Link
          href={`/${locale}/app/super-admin/blog/${post.value.id}?version=${translation.locale}`}
        >
          {t('blog.admin.edit')}
        </Link>
      </p>
      <BlogArticle locale={translation.locale} post={post.value} translation={translation} />
    </section>
  );
}
