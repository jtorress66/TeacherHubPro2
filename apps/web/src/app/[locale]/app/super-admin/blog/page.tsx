import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createTranslator, localeInfo } from '@thp/i18n';
import { NewBlogPostForm } from '../../../../../components/blog-forms.tsx';
import { SuperAdminNav } from '../../../../../components/super-admin-nav.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** Every blog post, drafts included, with each language's state; and a form to start one. */
export default async function BlogPostsPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale, { needsAccess: false });
  const posts = await getAppContainer().blog.listForEditors.execute({ actor: user });
  if (!posts.ok) notFound();
  const base = `/${locale}/app/super-admin/blog`;

  return (
    <section className="stack">
      <h1>{t('blog.admin.title')}</h1>
      <SuperAdminNav locale={locale} />
      <p className="muted">{t('blog.admin.intro')}</p>
      <NewBlogPostForm locale={locale} />
      {posts.value.length === 0 ? (
        <p className="muted">{t('blog.admin.none')}</p>
      ) : (
        <ul className="list" aria-label={t('blog.admin.title')}>
          {posts.value.map((post) => {
            // The title in the page's language when there is one, else the first written.
            const first =
              post.translations.find((tr) => tr.locale === locale) ?? post.translations[0];
            return (
              <li key={post.id}>
                <Link href={`${base}/${post.id}?version=${first?.locale ?? locale}`}>
                  {first?.title ?? post.id}
                </Link>{' '}
                <span className="hint">{t(`blog.categories.${post.category}`)}</span>{' '}
                {post.translations.map((translation) => (
                  <span key={translation.locale} className="badge">
                    {localeInfo[translation.locale].nativeName}:{' '}
                    {t(`blog.admin.status_${translation.status}`)}
                  </span>
                ))}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
