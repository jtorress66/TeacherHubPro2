import type { ProgressReport } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { formatPercent } from '../server/gradebook-display.ts';
import { ProgressSignForm } from './progress-forms.tsx';
import { TableScroll } from './table-scroll.tsx';

/**
 * The progress reports a family was sent, newest first: each one as it was when sent, with its
 * signature, or the form to sign that they read it.
 */
export function FamilyProgressReports({
  locale,
  token,
  reports,
  when,
}: {
  readonly locale: Locale;
  readonly token: string;
  readonly reports: readonly ProgressReport[];
  readonly when: Intl.DateTimeFormat;
}) {
  const t = createTranslator(locale);
  return (
    <section className="stack" aria-labelledby="family-progress-heading">
      <h2 id="family-progress-heading">{t('progress.portalHeading')}</h2>
      <p className="no-print">{t('progress.portalIntro')}</p>
      <ul className="list" aria-label={t('progress.portalHeading')}>
        {reports.map((report) => {
          const { snapshot } = report;
          return (
            <li key={report.id} className="card stack" data-testid="family-progress">
              <p>
                <strong>{report.title}</strong>{' '}
                <span className="muted">
                  {snapshot.className} ·{' '}
                  {t('progress.sentOn', { date: when.format(report.sentAt) })}
                </span>
              </p>
              {snapshot.overall === null ? (
                <p>{t('progress.noGrades')}</p>
              ) : (
                <p className="live-standing">
                  {t('progress.overall', {
                    percent: formatPercent(snapshot.overall, locale),
                    letter: snapshot.letter ?? '—',
                  })}
                </p>
              )}
              {snapshot.categories.length === 0 ? null : (
                <TableScroll>
                  <table className="table" aria-label={report.title}>
                    <thead>
                      <tr>
                        <th scope="col">{t('progress.col_category')}</th>
                        <th scope="col">{t('progress.col_weight')}</th>
                        <th scope="col">{t('progress.col_grade')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {snapshot.categories.map((category) => (
                        <tr key={category.name}>
                          <td>{category.name}</td>
                          <td>{formatPercent(category.weightPercent, locale)}</td>
                          <td>{formatPercent(category.percentage, locale)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableScroll>
              )}
              <p>
                {t('progress.attendance', {
                  days: snapshot.attendance.days,
                  present: snapshot.attendance.present,
                  absent: snapshot.attendance.absent,
                  tardy: snapshot.attendance.tardy,
                  excused: snapshot.attendance.excused,
                })}
              </p>
              {snapshot.comment === null ? null : (
                <div>
                  <h3>{t('progress.comment')}</h3>
                  <p className="announcement-body">{snapshot.comment}</p>
                </div>
              )}
              {report.signedAt === null || report.signedName === null ? (
                <ProgressSignForm
                  locale={locale}
                  token={token}
                  reportId={report.id}
                  title={report.title}
                />
              ) : (
                <p data-testid="family-progress-signed">
                  {t('progress.signedNote', {
                    name: report.signedName,
                    date: when.format(report.signedAt),
                  })}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
