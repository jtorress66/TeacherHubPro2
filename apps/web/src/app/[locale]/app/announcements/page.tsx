import type { Metadata } from 'next';
import { createTranslator } from '@thp/i18n';
import { postedOn } from '../../../../components/school-news.tsx';
import { AnnouncementForm } from '../../../../components/school-news-forms.tsx';
import { CreateClassStep } from '../../../../components/next-step.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { deleteAnnouncementAction } from '../../../_lib/school-news-actions.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('schoolNews.announcementsTitle') };
}

/**
 * News for families: the whole school's (from whoever runs it) and each class's (from its
 * teacher). Families read them in their portal; posting can also email them.
 */
export default async function AnnouncementsPage(
  props: LocaleParams & { readonly searchParams: Promise<{ deleted?: string }> },
) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const list = await getAppContainer().listAnnouncements.execute({ actor: user });
  const { deleted } = await props.searchParams;
  const canPost = list.canPostToSchool || list.classes.length > 0;

  return (
    <section className="stack">
      <h1>{t('schoolNews.announcementsTitle')}</h1>
      <p>{t('schoolNews.announcementsIntro')}</p>
      {deleted === '1' ? (
        <p role="status" className="notice">
          {t('schoolNews.deleted')}
        </p>
      ) : null}

      <section className="card stack" aria-labelledby="new-announcement-heading">
        <h2 id="new-announcement-heading">{t('schoolNews.newAnnouncement')}</h2>
        {canPost ? (
          <AnnouncementForm
            locale={locale}
            canPostToSchool={list.canPostToSchool}
            classes={list.classes.map((cls) => ({ id: cls.id, name: cls.name }))}
          />
        ) : (
          <CreateClassStep locale={locale} text={t('schoolNews.noClasses')} />
        )}
      </section>

      <section className="stack" aria-labelledby="announcements-heading">
        <h2 id="announcements-heading">{t('schoolNews.listHeading')}</h2>
        {list.announcements.length === 0 ? (
          <p className="muted">{t('schoolNews.noAnnouncements')}</p>
        ) : (
          <ul className="list announcements" aria-label={t('schoolNews.listHeading')}>
            {list.announcements.map(({ announcement, className, authorName, canRemove }) => (
              <li key={announcement.id} data-testid="announcement">
                <h3>{announcement.title}</h3>
                <p className="hint">
                  <span className="badge">{className ?? t('schoolNews.forSchool')}</span>{' '}
                  {t('schoolNews.byline', {
                    name: authorName,
                    date: postedOn(announcement, locale),
                  })}
                  {announcement.emailFamilies ? ` · ${t('schoolNews.emailed')}` : ''}
                </p>
                <p className="announcement-body">{announcement.body}</p>
                {canRemove ? (
                  <form action={deleteAnnouncementAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="announcementId" value={announcement.id} />
                    <button
                      type="submit"
                      className="button secondary"
                      aria-label={t('schoolNews.deleteLabel', { title: announcement.title })}
                    >
                      {t('schoolNews.delete')}
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
