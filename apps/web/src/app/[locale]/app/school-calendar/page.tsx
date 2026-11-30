import type { Metadata } from 'next';
import { localDateIn } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { eventDates } from '../../../../components/school-news.tsx';
import { SchoolEventForm } from '../../../../components/school-news-forms.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { deleteSchoolEventAction } from '../../../_lib/school-news-actions.ts';
import { teacherTimeZone } from '../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('schoolNews.calendarTitle') };
}

/**
 * The school calendar: days with no school and events still to come. Everyone in the school
 * sees it; whoever runs the school adds and deletes days. Families see the next 90 days.
 */
export default async function SchoolCalendarPage(
  props: LocaleParams & { readonly searchParams: Promise<{ deleted?: string }> },
) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const app = getAppContainer();
  const today = localDateIn(new Date(), await teacherTimeZone());
  const { canManage, events } = await app.listSchoolEvents.execute({ actor: user, today });
  const { deleted } = await props.searchParams;

  return (
    <section className="stack">
      <h1>{t('schoolNews.calendarTitle')}</h1>
      <p>{t('schoolNews.calendarIntro')}</p>
      {canManage ? null : <p className="muted">{t('schoolNews.calendarReadOnly')}</p>}
      <p className="hint">{t('schoolNews.calendarLinkHint')}</p>
      {deleted === '1' ? (
        <p role="status" className="notice">
          {t('schoolNews.deleted')}
        </p>
      ) : null}

      {canManage ? (
        <section className="card stack" aria-labelledby="new-event-heading">
          <h2 id="new-event-heading">{t('schoolNews.newEvent')}</h2>
          <SchoolEventForm locale={locale} />
        </section>
      ) : null}

      <section className="stack" aria-labelledby="events-heading">
        <h2 id="events-heading">{t('schoolNews.upcoming')}</h2>
        {events.length === 0 ? (
          <p className="muted">{t('schoolNews.noEvents')}</p>
        ) : (
          <ul className="list" aria-label={t('schoolNews.upcoming')}>
            {events.map((event) => (
              <li key={event.id} data-testid="school-event">
                <strong>{eventDates(event, locale)}</strong>{' '}
                <span className={`badge ${event.kind === 'no_school' ? 'priority-high' : ''}`}>
                  {t(`schoolNews.kind_${event.kind}`)}
                </span>{' '}
                {event.title}
                {event.notes === null ? null : <span className="hint"> · {event.notes}</span>}
                {canManage ? (
                  <form action={deleteSchoolEventAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="eventId" value={event.id} />
                    <button
                      type="submit"
                      className="button secondary"
                      aria-label={t('schoolNews.deleteLabel', { title: event.title })}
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
