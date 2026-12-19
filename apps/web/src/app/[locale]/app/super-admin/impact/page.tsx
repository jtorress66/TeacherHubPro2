import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { impactChangeKinds, impactCode } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { SuperAdminNav } from '../../../../../components/super-admin-nav.tsx';
import { TableScroll } from '../../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

/**
 * Super admin: every school's impact reports, with the school named, and TeacherHubPro's
 * totals from the reports whose schools agreed to be counted (sums of counts only).
 */
export default async function AdminImpactPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const found = await getAppContainer().listAllImpactReports.execute({ actor: user });
  if (!found.ok) notFound();
  const { rows, totals } = found.value;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const hours = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

  return (
    <section className="stack impact-page">
      <h1>{t('skills.impactNav')}</h1>
      <SuperAdminNav locale={locale} />
      <p>{t('skills.impactAdminIntro')}</p>

      <section
        className="card stack impact-totals"
        aria-labelledby="impact-totals-heading"
        data-testid="impact-totals"
      >
        <h2 id="impact-totals-heading">{t('skills.impactAdminTotalsTitle')}</h2>
        <p className="hint">{t('skills.impactAdminTotalsHint')}</p>
        {totals.reports === 0 ? (
          <p className="muted">{t('skills.impactAdminTotalsNone')}</p>
        ) : (
          <>
            <dl className="school-figures">
              <div>
                <dt>{t('skills.impactAdminReports')}</dt>
                <dd>{totals.reports}</dd>
              </div>
              <div>
                <dt>{t('skills.impactAdminSchools')}</dt>
                <dd>{totals.schools}</dd>
              </div>
              <div>
                <dt>{t('skills.schoolImpactApproved')}</dt>
                <dd>{totals.plans.approved}</dd>
              </div>
              <div>
                <dt>{t('skills.impactApprovalsTitle')}</dt>
                <dd>{totals.aiApprovals}</dd>
              </div>
              <div>
                <dt>{t('skills.impactAdminHours')}</dt>
                <dd>{hours.format(totals.hoursSaved)}</dd>
              </div>
            </dl>
            <ul className="school-outcomes">
              <li className="family-status school-outcome is-worked">
                {t('skills.outcome_worked')}: {totals.plans.worked}
              </li>
              <li className="family-status school-outcome is-partly">
                {t('skills.outcome_partly')}: {totals.plans.partly}
              </li>
              <li className="family-status school-outcome is-not_worked">
                {t('skills.outcome_not_worked')}: {totals.plans.not_worked}
              </li>
              <li className="family-status school-outcome">
                {t('skills.followUpNotRecorded')}: {totals.plans.notRecorded}
              </li>
            </ul>
            <p>
              {t('skills.schoolImpactMovedUp', {
                count: totals.students.movedUp,
                total: totals.students.compared,
              })}
            </p>
            <TableScroll>
              <table className="roster" aria-labelledby="impact-totals-heading">
                <thead>
                  <tr>
                    <th scope="col">{t('skills.impactMeasure')}</th>
                    <th scope="col">{t('skills.impactAdminRose')}</th>
                    <th scope="col">{t('skills.impactAdminFell')}</th>
                    <th scope="col">{t('skills.impactAdminHeld')}</th>
                  </tr>
                </thead>
                <tbody>
                  {impactChangeKinds.map((kind) => (
                    <tr key={kind}>
                      <th scope="row">{t(`skills.pilotGoal_${kind}`)}</th>
                      <td>{totals.changes[kind].rose}</td>
                      <td>{totals.changes[kind].fell}</td>
                      <td>{totals.changes[kind].held}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </>
        )}
      </section>

      <section className="card stack" aria-labelledby="impact-all-heading">
        <h2 id="impact-all-heading">{t('skills.impactAdminAllTitle')}</h2>
        {rows.length === 0 ? (
          <p className="muted">{t('skills.impactAdminNone')}</p>
        ) : (
          <TableScroll>
            <table className="roster" aria-labelledby="impact-all-heading">
              <thead>
                <tr>
                  <th scope="col">{t('skills.impactAdminSchool')}</th>
                  <th scope="col">{t('skills.impactTitle')}</th>
                  <th scope="col">{t('skills.impactAdminPublished')}</th>
                  <th scope="col">{t('skills.impactCode')}</th>
                  <th scope="col">{t('skills.impactShareTitle')}</th>
                  <th scope="col">{t('skills.impactInTotalsBadge')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ report, school }) => (
                  <tr key={report.id} data-testid="impact-admin-row">
                    <td>{school?.name ?? report.content.schoolName}</td>
                    <td>
                      <Link href={`/${locale}/app/impact/${report.id}?school=${report.schoolId}`}>
                        {report.content.title}
                      </Link>
                    </td>
                    <td>{day.format(report.publishedAt)}</td>
                    <td>{impactCode(report.fingerprint)}</td>
                    <td>{report.share === null ? t('skills.impactNo') : t('skills.impactYes')}</td>
                    <td>{report.inTotals ? t('skills.impactYes') : t('skills.impactNo')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
      </section>
    </section>
  );
}
