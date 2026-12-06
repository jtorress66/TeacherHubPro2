import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { SocialPost } from '@thp/domain';
import { createTranslator, localeInfo, type Locale } from '@thp/i18n';
import { SeoRefreshProgress } from '../../../../../components/seo-forms.tsx';
import { CopyPostButton, DraftSocialForm } from '../../../../../components/social-forms.tsx';
import { SuperAdminNav } from '../../../../../components/super-admin-nav.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { decideSocialPostAction } from '../../../../_lib/social-actions.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

const channelNames = { linkedin: 'LinkedIn', youtube: 'YouTube' } as const;

function Post(props: {
  readonly post: SocialPost;
  readonly locale: Locale;
  readonly site: string;
}) {
  const { post, locale } = props;
  const t = createTranslator(locale);
  const heading = `social-${post.id}`;
  const link = `${props.site}${post.path}`;
  const full = `${post.text}\n\n${link}`;
  return (
    <li className="card stack" aria-labelledby={heading}>
      <h3 id={heading}>
        {channelNames[post.channel]} · {localeInfo[post.locale].nativeName}
      </h3>
      <p className="hint">
        <a href={post.path}>{post.path}</a> ·{' '}
        <span className="chip">{t(`social.status_${post.status}`)}</span>
      </p>
      <p style={{ whiteSpace: 'pre-wrap' }}>{full}</p>
      {post.status === 'pending' ? (
        <div className="button-row">
          <CopyPostButton locale={locale} text={full} />
          {(['posted', 'dismissed'] as const).map((decision) => (
            <form key={decision} action={decideSocialPostAction}>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="id" value={post.id} />
              <input type="hidden" name="decision" value={decision} />
              <button type="submit" className="button secondary">
                {t(decision === 'posted' ? 'social.markPosted' : 'social.dismiss')}
              </button>
            </form>
          ))}
        </div>
      ) : null}
    </li>
  );
}

/**
 * Marketing, for super admins: each Monday the assistant drafts LinkedIn and YouTube posts about
 * the week's blog posts, in English and Spanish; the founder copies each to the network.
 */
export default async function MarketingPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale, { needsAccess: false });
  const app = getAppContainer();
  const listed = await app.listSocialPosts.execute({ actor: user });
  if (!listed.ok) notFound();
  const { posts, drafting } = listed.value;
  const weeks = [...new Set(posts.map((post) => post.week))];
  const weekName = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' });

  return (
    <section className="stack">
      <h1>{t('social.title')}</h1>
      <SuperAdminNav locale={locale} />
      <p>{t('social.intro')}</p>
      <p className="hint">{t('social.howTo')}</p>
      <DraftSocialForm locale={locale} />
      <SeoRefreshProgress locale={locale} refreshing={drafting} message={t('social.drafting')} />
      {posts.length === 0 ? <p className="muted">{t('social.empty')}</p> : null}
      {weeks.map((week) => (
        <section key={week} className="stack" aria-labelledby={`week-${week}`}>
          <h2 id={`week-${week}`}>
            {t('social.week', { date: weekName.format(new Date(`${week}T00:00:00Z`)) })}
          </h2>
          <ul className="stack" style={{ listStyle: 'none', padding: 0 }}>
            {posts
              .filter((post) => post.week === week)
              .map((post) => (
                <Post key={post.id} post={post} locale={locale} site={app.appUrl} />
              ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
