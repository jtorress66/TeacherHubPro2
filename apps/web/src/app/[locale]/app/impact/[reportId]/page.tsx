import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ImpactReportId, SchoolId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { deleteImpactAction, stopSharingImpactAction } from '../../../../_lib/impact-actions.ts';
import {
  ImpactButton,
  ImpactSummaryForm,
  ImpactTotalsForm,
  ShareImpactForm,
} from '../../../../../components/impact-forms.tsx';
import {
  ImpactHeading,
  ImpactReportBody,
  ImpactSeal,
  ImpactSummary,
} from '../../../../../components/impact-view.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; reportId: string }>;
  readonly searchParams: Promise<{ school?: string; done?: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const doneKeys = {
  published: 'skills.impactDone_published',
  summary: 'skills.impactDone_summary',
  totals: 'skills.impactDone_totals',
  stopped: 'skills.impactDone_stopped',
} as const;

const isDone = (value: unknown): value is keyof typeof doneKeys =>
  typeof value === 'string' && value in doneKeys;

/**
 * TeacherHubPro 2.0: one published impact report, frozen and sealed, with the school's own
 * summary, its choice about TeacherHubPro's totals, its share link and a printable copy. A
 * principal views it; a super admin opens any school's by naming the school.
 */
export default async function ImpactReportPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { reportId } = await props.params;
  const { school: schoolParam, done } = await props.searchParams;
  const { user, school } = await requireUser(locale);
  const superAdmin = user.role === 'super_admin';
  if (!school.preview && !superAdmin) notFound();
  const timeZone = await teacherTimeZone();
  const app = getAppContainer();
  const asAdmin = superAdmin && schoolParam !== undefined;
  const found = await app.getImpactReport.execute({
    actor: user,
    reportId: reportId as ImpactReportId,
    schoolId: asAdmin ? (schoolParam as SchoolId) : undefined,
  });
  if (!found.ok) notFound();
  const { report, verified, code, canManage } = found.value;
  const expires = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone });
  const base = `/${locale}/app/impact`;
  const back = asAdmin ? `/${locale}/app/super-admin/impact` : base;
  const print = `${base}/${report.id}/print${asAdmin ? `?school=${report.schoolId}` : ''}`;

  return (
    <section className="stack report impact-report">
      <p className="no-print">
        <Link href={back}>← {t('skills.impactBack')}</Link>
      </p>
      {isDone(done) ? (
        <p className="notice" role="status">
          {t(doneKeys[done])}
        </p>
      ) : null}
      <ImpactHeading
        locale={locale}
        content={report.content}
        publishedAt={report.publishedAt}
        timeZone={timeZone}
      />
      <p className="actions no-print">
        <Link className="button secondary" href={print}>
          {t('skills.impactPrint')}
        </Link>
      </p>
      <ImpactSeal
        locale={locale}
        code={code}
        fingerprint={report.fingerprint}
        verified={verified}
      />
      {report.summary === null ? null : <ImpactSummary locale={locale} summary={report.summary} />}
      <ImpactReportBody locale={locale} content={report.content} />

      {canManage ? (
        <section
          id="impact-manage"
          className="card stack impact-manage no-print"
          aria-labelledby="impact-manage-heading"
        >
          <h2 id="impact-manage-heading">{t('skills.impactManageTitle')}</h2>

          <section id="impact-summary" className="stack" aria-labelledby="impact-summary-heading">
            <h3 id="impact-summary-heading">{t('skills.impactSummaryTitle')}</h3>
            <ImpactSummaryForm locale={locale} reportId={report.id} summary={report.summary} />
          </section>

          <section className="stack" aria-labelledby="impact-share-heading">
            <h3 id="impact-share-heading">{t('skills.impactShareTitle')}</h3>
            <p className="hint">{t('skills.impactShareHint')}</p>
            <p data-testid="impact-share-status">
              {report.share === null
                ? t('skills.impactShareOff')
                : t('skills.impactShareOn', { date: expires.format(report.share.expiresAt) })}
            </p>
            <ShareImpactForm locale={locale} reportId={report.id} shared={report.share !== null} />
            {report.share === null ? null : (
              <ImpactButton
                action={stopSharingImpactAction}
                values={{ locale, reportId: report.id }}
                label={t('skills.impactShareStop')}
              />
            )}
          </section>

          <section className="stack" aria-labelledby="impact-totals-heading">
            <h3 id="impact-totals-heading">{t('skills.impactTotalsTitle')}</h3>
            <ImpactTotalsForm locale={locale} reportId={report.id} inTotals={report.inTotals} />
          </section>

          <section className="stack" aria-labelledby="impact-delete-heading">
            <h3 id="impact-delete-heading">{t('skills.impactDeleteTitle')}</h3>
            <p className="hint">{t('skills.impactDeleteHint')}</p>
            <ImpactButton
              action={deleteImpactAction}
              values={{ locale, reportId: report.id }}
              label={t('skills.impactDelete')}
              tone="danger"
            />
          </section>
        </section>
      ) : null}
    </section>
  );
}
