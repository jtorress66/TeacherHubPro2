import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { maxListedRecordViews, retentionRules } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { ActivityLog } from '../../../../components/activity-log.tsx';
import { ConsentOverviewCard } from '../../../../components/privacy-view.tsx';
import { TableScroll } from '../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../container.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

const steps = [
  'skills.privacyStep1',
  'skills.privacyStep2',
  'skills.privacyStep3',
  'skills.privacyStep4',
] as const;

const who = ['teacher', 'principal', 'admin', 'family', 'student'] as const;

/**
 * TeacherHubPro 2.0: the privacy center, for whoever runs the school and its principal. Who can
 * see what, the access log, family consents as counts, how long data is kept and recent changes.
 * It only shows: nothing here changes student data.
 */
export default async function PrivacyPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const app = getAppContainer();
  const [log, consents, names] = await Promise.all([
    app.listRecordViews.execute({ actor: user }),
    app.getConsentOverview.execute({ actor: user }),
    app.listSchoolNames.execute({ actor: user }),
  ]);
  if (!log.ok || !consents.ok || !names.ok) notFound();
  const day = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  const dueDay = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: await teacherTimeZone(),
  });

  return (
    <section className="stack privacy-page">
      <header className="page-hero card growth-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('skills.privacyEyebrow')}</p>
          <h1>{t('skills.privacyNav')}</h1>
          <p>{t('skills.privacyIntro')}</p>
          <p className="growth-private" data-testid="privacy-view-only">
            {t('skills.privacyViewOnly')}
          </p>
        </div>
      </header>
      <section className="card stack" aria-labelledby="privacy-steps-heading">
        <h2 id="privacy-steps-heading">{t('skills.privacyStepsTitle')}</h2>
        <ol className="project-steps">
          {steps.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </section>

      <section className="card stack" aria-labelledby="privacy-who-heading">
        <h2 id="privacy-who-heading">{t('skills.privacyWhoTitle')}</h2>
        <TableScroll>
          <table className="roster privacy-who" aria-labelledby="privacy-who-heading">
            <thead>
              <tr>
                <th scope="col">{t('skills.privacyWhoRole')}</th>
                <th scope="col">{t('skills.privacyWhoSees')}</th>
                <th scope="col">{t('skills.privacyWhoChanges')}</th>
              </tr>
            </thead>
            <tbody>
              {who.map((role) => (
                <tr key={role}>
                  <th scope="row">{t(`skills.privacyWho_${role}`)}</th>
                  <td>{t(`skills.privacyWhoSees_${role}`)}</td>
                  <td>{t(`skills.privacyWhoChanges_${role}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      </section>

      <section id="access-log" className="card stack" aria-labelledby="privacy-access-heading">
        <div className="privacy-head">
          <h2 id="privacy-access-heading">{t('skills.privacyAccessTitle')}</h2>
          {log.value.length === 0 ? null : (
            <a
              className="button secondary"
              href={`/api/privacy/access-log?locale=${locale}`}
              download
            >
              {t('skills.privacyAccessDownload')}
            </a>
          )}
        </div>
        <p className="hint">{t('skills.privacyAccessIntro')}</p>
        {log.value.length === 0 ? (
          <p className="muted">{t('skills.privacyAccessEmpty')}</p>
        ) : (
          <>
            {log.value.length >= maxListedRecordViews ? (
              <p className="hint">
                {t('skills.privacyAccessLatest', { count: maxListedRecordViews })}
              </p>
            ) : null}
            <TableScroll>
              <table
                className="roster"
                aria-labelledby="privacy-access-heading"
                data-testid="access-log"
              >
                <thead>
                  <tr>
                    <th scope="col">{t('skills.privacyAccessDay')}</th>
                    <th scope="col">{t('skills.privacyAccessPerson')}</th>
                    <th scope="col">{t('skills.privacyAccessStudent')}</th>
                    <th scope="col">{t('skills.privacyAccessClass')}</th>
                    <th scope="col">{t('skills.privacyAccessRecord')}</th>
                  </tr>
                </thead>
                <tbody>
                  {log.value.map((row) => (
                    <tr key={`${row.view.viewerId}-${row.view.studentId}-${row.view.day}`}>
                      <td>
                        <time dateTime={row.view.day}>
                          {day.format(new Date(`${row.view.day}T12:00:00Z`))}
                        </time>
                      </td>
                      <td>{row.viewerName}</td>
                      <td>{row.studentName}</td>
                      <td>{row.className}</td>
                      <td>
                        <span className="growth-kind">
                          {t(`skills.privacyRecord_${row.view.kind}`)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </>
        )}
      </section>

      <section id="consents" className="card stack" aria-labelledby="privacy-consent-heading">
        <h2 id="privacy-consent-heading">{t('skills.privacyConsentTitle')}</h2>
        <p className="hint">{t('skills.privacyConsentIntro')}</p>
        {consents.value.requests.length === 0 ? (
          <p className="muted">{t('skills.privacyConsentEmpty')}</p>
        ) : (
          <ul className="privacy-consents">
            {consents.value.requests.map((row) => (
              <ConsentOverviewCard
                key={row.request.id}
                locale={locale}
                row={row}
                canOpen={consents.value.canOpen}
                due={
                  row.request.dueDate === null
                    ? null
                    : dueDay.format(new Date(`${row.request.dueDate}T12:00:00Z`))
                }
              />
            ))}
          </ul>
        )}
      </section>

      <section id="retention" className="card stack" aria-labelledby="privacy-retention-heading">
        <h2 id="privacy-retention-heading">{t('skills.privacyRetentionTitle')}</h2>
        <p className="hint">{t('skills.privacyRetentionIntro')}</p>
        <TableScroll>
          <table
            className="roster"
            aria-labelledby="privacy-retention-heading"
            data-testid="retention"
          >
            <thead>
              <tr>
                <th scope="col">{t('skills.privacyRetentionData')}</th>
                <th scope="col">{t('skills.privacyRetentionKept')}</th>
                <th scope="col">{t('skills.privacyRetentionThen')}</th>
              </tr>
            </thead>
            <tbody>
              {retentionRules.map((rule) => (
                <tr key={rule.id}>
                  <th scope="row">{t(`skills.privacyRetention_${rule.id}`)}</th>
                  <td>{t('skills.privacyRetentionDays', { days: rule.days })}</td>
                  <td>{t(`skills.privacyEnds_${rule.ends}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
        <p className="muted small">{t('skills.privacyRetentionRest')}</p>
      </section>

      <ActivityLog locale={locale} actor={user} schoolId={school.id} names={names.value} />
    </section>
  );
}
