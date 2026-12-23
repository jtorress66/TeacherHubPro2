import type { Metadata } from 'next';
import { familyCardIn } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { FamilySupportCards } from '../../../../components/family-support-cards.tsx';
import { FamilyCardItem } from '../../../../components/family-card-view.tsx';
import { PrintButton } from '../../../../components/browser-helpers.tsx';
import { ConsentAnswerForm } from '../../../../components/consent-forms.tsx';
import { FamilyProgressReports } from '../../../../components/progress-report-view.tsx';
import { ReturnUploadForm } from '../../../../components/document-forms.tsx';
import { LunchDayItems } from '../../../../components/lunch-menu.tsx';
import { FamilyHomeworkList } from '../../../../components/homework.tsx';
import { FamilyMessageForm } from '../../../../components/message-forms.tsx';
import { MessageThread } from '../../../../components/message-thread.tsx';
import { AnnouncementItems, SchoolEventItems } from '../../../../components/school-news.tsx';
import { getAppContainer } from '../../../../container.ts';
import { familyCalendarUrl } from '../../../../server/calendar-feed.ts';
import { teacherTimeZone } from '../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';
import { TableScroll } from '../../../../components/table-scroll.tsx';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; token: string }> };

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'TeacherHubPro',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/** A family's read-only view of one student, opened from their private link. */
export default async function FamilyPortalPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { token } = await props.params;
  const app = getAppContainer();
  const timeZone = await teacherTimeZone();
  const found = await app.openFamilyPortal.execute({ token, timeZone });
  if (!found.ok) {
    return (
      <main className="student-page">
        <p role="alert" className="alert">
          {'code' in found.error && found.error.code === 'plan_ended'
            ? t('errors.plan_ended')
            : t('family.notFound')}
        </p>
      </main>
    );
  }
  const {
    firstName,
    lastName,
    className,
    schoolName,
    report,
    announcements,
    events,
    lunch,
    documents,
    logoKey,
    contacts,
    consents,
    progressReports,
    homework,
    learning,
    supports,
  } = found.value;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const date = (value: string) => day.format(new Date(`${value}T12:00:00Z`));
  const answeredOn = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone });
  const { attendance, games } = report;
  const conversation = await app.readFamilyMessages.execute({ token });
  const messages = conversation.ok ? conversation.value : [];
  const newIds = new Set(messages.filter((m) => m.isNew).map((m) => m.id));

  return (
    <main className="student-page stack family-portal">
      <header className="portal-school">
        {logoKey === null ? null : (
          // Decorative: the school's name is right next to it. The key changes with each upload.
          <img
            src={`/api/school-logo/family/${encodeURIComponent(token)}?v=${encodeURIComponent(logoKey)}`}
            alt=""
            className="portal-school-logo"
            data-testid="portal-school-logo"
          />
        )}
        <div>
          <p className="portal-school-name">{schoolName}</p>
          <p className="portal-class-name">{className}</p>
        </div>
      </header>
      <h1>{t('family.title', { name: `${firstName} ${lastName}` })}</h1>
      <p className="notice">{t('family.readOnly')}</p>
      <p className="no-print">
        <PrintButton locale={locale} label={t('family.print')} />
      </p>

      {learning.length === 0 ? null : (
        <section className="stack family-learning" aria-labelledby="family-learning-heading">
          <h2 id="family-learning-heading">
            {t('skills.familyLearningTitle', { name: firstName })}
          </h2>
          <p className="hint">{t('skills.familyLearningIntro', { name: firstName })}</p>
          <div className="family-cards">
            {learning.map(({ card, progress }) => (
              <FamilyCardItem
                key={card.id}
                locale={locale}
                view={familyCardIn(card, locale)}
                progress={progress}
              />
            ))}
          </div>
          <p className="hint">{t('skills.familyProgressNote')}</p>
        </section>
      )}

      {supports.length === 0 ? null : (
        <section className="stack family-learning" aria-labelledby="family-supports-heading">
          <h2 id="family-supports-heading">
            {t('familySupports.portalTitle', { name: firstName })}
          </h2>
          <p className="hint">{t('familySupports.portalIntro')}</p>
          <FamilySupportCards locale={locale} supports={supports} heading="h3" />
          <p className="no-print">
            <a href="#family-messages-heading">{t('familySupports.portalAsk')}</a>
          </p>
        </section>
      )}

      {progressReports.length === 0 ? null : (
        <FamilyProgressReports
          locale={locale}
          token={token}
          reports={progressReports}
          when={answeredOn}
        />
      )}

      <section className="stack" aria-labelledby="family-consent-heading">
        <h2 id="family-consent-heading">{t('consent.portalHeading')}</h2>
        {consents.length === 0 ? (
          <p>{t('consent.portalNone')}</p>
        ) : (
          <>
            <p className="no-print">{t('consent.portalIntro')}</p>
            <ul className="list" aria-label={t('consent.portalHeading')}>
              {consents.map(({ request, latest }) => (
                <li key={request.id} data-testid="family-consent" className="stack consent-item">
                  <p>
                    <strong>{request.title}</strong>{' '}
                    <span className="badge">{t(`consent.badge_${request.kind}`)}</span>
                  </p>
                  <p className="announcement-body">{request.details}</p>
                  {request.dueDate === null ? null : (
                    <p className="hint">{t('consent.dueOn', { date: date(request.dueDate) })}</p>
                  )}
                  {latest === null ? null : (
                    <p data-testid="family-consent-answer">
                      {t('consent.portalAnswer', {
                        status: t(`consent.status_${latest.decision}`),
                        name: latest.signedName,
                        date: answeredOn.format(latest.answeredAt),
                      })}
                      <br />
                      <span className="hint no-print">{t('consent.portalChange')}</span>
                    </p>
                  )}
                  <ConsentAnswerForm
                    locale={locale}
                    token={token}
                    requestId={request.id}
                    title={request.title}
                    answered={latest !== null}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="stack" aria-labelledby="family-news-heading">
        <h2 id="family-news-heading">{t('schoolNews.portalAnnouncements')}</h2>
        {announcements.length === 0 ? (
          <p>{t('schoolNews.portalNoAnnouncements')}</p>
        ) : (
          <AnnouncementItems announcements={announcements} locale={locale} />
        )}
      </section>

      <section className="stack" aria-labelledby="family-calendar-heading">
        <h2 id="family-calendar-heading">{t('schoolNews.portalCalendar')}</h2>
        {events.length === 0 ? (
          <p>{t('schoolNews.portalNoEvents')}</p>
        ) : (
          <SchoolEventItems
            events={events}
            locale={locale}
            label={t('schoolNews.portalCalendar')}
          />
        )}
        <p className="no-print">
          <a className="button secondary" href={familyCalendarUrl(app.appUrl, token, locale)}>
            {t('schoolNews.portalAddCalendar')}
          </a>
        </p>
        <p className="hint no-print">{t('schoolNews.portalAddCalendarHint')}</p>
      </section>

      <section className="stack" aria-labelledby="family-lunch-heading">
        <h2 id="family-lunch-heading">{t('lunchMenu.portalHeading')}</h2>
        {lunch.days.length === 0 ? (
          <p>{t('lunchMenu.portalNone')}</p>
        ) : (
          <LunchDayItems days={lunch.days} locale={locale} label={t('lunchMenu.portalHeading')} />
        )}
        {lunch.pdf === null ? null : (
          <p className="no-print">
            <a
              className="button secondary"
              href={`/api/lunch-menu/family/${encodeURIComponent(token)}`}
              target="_blank"
              rel="noopener"
            >
              {t('lunchMenu.portalPdf')}
            </a>
          </p>
        )}
      </section>

      <section className="stack" aria-labelledby="family-contacts-heading">
        <h2 id="family-contacts-heading">{t('contacts.familyHeading')}</h2>
        {contacts === null ||
        (contacts.guardians.length === 0 && contacts.emergency.length === 0) ? (
          <p>{t('contacts.familyNone')}</p>
        ) : (
          <>
            <ul
              className="list"
              aria-label={t('contacts.familyHeading')}
              data-testid="family-contacts"
            >
              {contacts.guardians.map((g, i) => (
                <li key={`g${String(i)}`}>
                  <strong>{g.name}</strong> ({t(`contacts.rel_${g.relationship}`)})
                  {[g.email, g.cellPhone, g.workPhone].filter((v) => v !== null).length === 0
                    ? null
                    : ` · ${[g.email, g.cellPhone, g.workPhone].filter((v) => v !== null).join(' · ')}`}
                  {g.canPickUp ? (
                    <>
                      {' '}
                      <span className="badge">{t('contacts.mayPickUp')}</span>
                    </>
                  ) : null}
                </li>
              ))}
              {contacts.emergency.map((e, i) => (
                <li key={`e${String(i)}`}>
                  {t('contacts.kind_emergency')}: <strong>{e.name}</strong> (
                  {t(`contacts.rel_${e.relationship}`)}) · {e.phone}
                </li>
              ))}
            </ul>
            <p className="hint">{t('contacts.familyIntro')}</p>
          </>
        )}
        <p className="no-print">
          <a href="#family-messages-heading">{t('contacts.familyHint')}</a>
        </p>
      </section>

      <section className="stack" aria-labelledby="family-messages-heading">
        <h2 id="family-messages-heading">{t('familyMessages.portalHeading')}</h2>
        <p className="no-print">{t('familyMessages.portalIntro')}</p>
        <p className="hint">{t('familyMessages.oversight')}</p>
        {messages.length === 0 ? (
          <p>{t('familyMessages.portalNone')}</p>
        ) : (
          <MessageThread
            messages={messages}
            locale={locale}
            label={t('familyMessages.portalHeading')}
            authorName={(m) =>
              t(m.from === 'family' ? 'familyMessages.from_family' : 'familyMessages.from_staff')
            }
            isNew={(m) => newIds.has(m.id)}
          />
        )}
        <FamilyMessageForm locale={locale} token={token} />
      </section>

      <section className="stack" aria-labelledby="family-documents-heading">
        <h2 id="family-documents-heading">{t('documents.portalHeading')}</h2>
        {documents.length === 0 ? (
          <p>{t('documents.portalNone')}</p>
        ) : (
          <ul className="list" aria-label={t('documents.portalHeading')}>
            {documents.map(({ document, latest }) => (
              <li key={document.id} data-testid="family-document" className="stack">
                <p>
                  <strong>{document.title}</strong>{' '}
                  {document.mustReturn ? (
                    <span className="badge priority-high">{t('documents.returnBadge')}</span>
                  ) : null}
                </p>
                <p className="no-print">
                  <a
                    className="button secondary"
                    href={`/api/documents/family/${encodeURIComponent(token)}/${document.id}`}
                    aria-label={t('documents.portalDownloadLabel', { title: document.title })}
                  >
                    {t('documents.portalDownload')}
                  </a>
                </p>
                {document.mustReturn ? (
                  <>
                    {latest === null ? null : (
                      <p data-testid="family-document-status">
                        {t('documents.portalStatus', {
                          status: t(`documents.status_${latest.status}`),
                        })}
                        {latest.note === null ? null : (
                          <>
                            <br />
                            {t('documents.portalNote', { note: latest.note })}
                          </>
                        )}
                      </p>
                    )}
                    <ReturnUploadForm
                      locale={locale}
                      token={token}
                      documentId={document.id}
                      title={document.title}
                    />
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <h2>{t('family.grades')}</h2>
      <p className="live-standing">
        {t('family.overall')}: {report.overall === null ? '—' : `${String(report.overall)}%`}
      </p>
      {report.assignments.length === 0 ? (
        <p>{t('family.noGrades')}</p>
      ) : (
        <TableScroll>
          <table className="table" aria-label={t('family.grades')}>
            <thead>
              <tr>
                <th scope="col">{t('family.assignment')}</th>
                <th scope="col">{t('family.due')}</th>
                <th scope="col">{t('family.score')}</th>
                <th scope="col">{t('family.comment')}</th>
              </tr>
            </thead>
            <tbody>
              {report.assignments.map((a, i) => (
                <tr key={i}>
                  <td>{a.title}</td>
                  <td>{a.dueDate === null ? '—' : date(a.dueDate)}</td>
                  <td>
                    {a.score === null
                      ? t(`family.status_${a.status}`)
                      : t('family.points', { score: a.score, points: a.points })}
                    {a.status === 'late' ? ` · ${t('family.status_late')}` : ''}
                  </td>
                  <td className="pre-line">{a.comment ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}

      <FamilyHomeworkList locale={locale} timeZone={timeZone} homework={homework} />

      <h2>{t('family.upcoming')}</h2>
      {report.upcoming.length === 0 ? (
        <p>{t('family.noUpcoming')}</p>
      ) : (
        <ul className="list" aria-label={t('family.upcoming')}>
          {report.upcoming.map((u, i) => (
            <li key={i}>
              {u.title} · {date(u.dueDate)}
            </li>
          ))}
        </ul>
      )}

      <h2>{t('family.attendance')}</h2>
      {attendance.summary.total === 0 ? (
        <p>{t('family.noAttendance')}</p>
      ) : (
        <>
          <p className="live-standing">
            {t('family.attendanceRate', { rate: attendance.rate ?? 0 })}
          </p>
          <ul className="list chips" aria-label={t('family.attendance')}>
            <li>
              {t('family.present')}: {attendance.summary.present}
            </li>
            <li>
              {t('family.absent')}: {attendance.summary.absent}
            </li>
            <li>
              {t('family.tardy')}: {attendance.summary.tardy}
            </li>
            <li>
              {t('family.excused')}: {attendance.summary.excused}
            </li>
          </ul>
          <h3>{t('family.recent')}</h3>
          <ul className="list" aria-label={t('family.recent')}>
            {attendance.recent.map((d) => (
              <li key={d.date}>
                {date(d.date)}: {t(`family.${d.status}`)}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>{t('family.learning')}</h2>
      {report.learning.length === 0 ? (
        <p>{t('family.noLearning')}</p>
      ) : (
        <ul className="list" aria-label={t('family.learning')}>
          {report.learning.map((s) => (
            <li key={s.subject}>
              {t(`assistant.subject_${s.subject}`)}:{' '}
              {t('family.lessons', { done: s.done, total: s.total })}
              {s.average === null ? '' : ` · ${String(s.average)}%`}
            </li>
          ))}
        </ul>
      )}

      <h2>{t('family.games')}</h2>
      <p>
        {games.plays === 0
          ? t('family.noGames')
          : t('family.gamesSummary', {
              plays: games.plays,
              best: games.best ?? 0,
              average: games.average ?? 0,
            })}
      </p>
    </main>
  );
}
