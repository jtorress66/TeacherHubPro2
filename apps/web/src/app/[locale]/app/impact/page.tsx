import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { impactCode } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { ChooseImpactForm, PublishImpactForm } from '../../../../components/impact-forms.tsx';
import { ImpactReportBody } from '../../../../components/impact-view.tsx';
import { getAppContainer } from '../../../../container.ts';
import { impactFormErrors, impactQuery } from '../../../../server/impact-view.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

type Props = LocaleParams & {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

const steps = [
  'skills.impactStep1',
  'skills.impactStep2',
  'skills.impactStep3',
  'skills.impactStep4',
] as const;

/**
 * TeacherHubPro 2.0: the school's verified impact reports. Whoever runs the school chooses a
 * period, previews it measured now beside the same number of days before, and publishes it,
 * frozen and sealed; its principal views them. Counts only, from recorded results; no AI.
 */
export default async function ImpactPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const query = await props.searchParams;
  const { user, school } = await requireUser(locale);
  if (!school.preview) notFound();
  const timeZone = await teacherTimeZone();
  const app = getAppContainer();
  const found = await app.getImpactReports.execute({ actor: user, timeZone });
  if (!found.ok) notFound();
  const { reports, classes, canManage } = found.value;
  const chosen = canManage ? impactQuery(query) : null;
  const preview =
    chosen === null
      ? null
      : await app.previewImpactReport.execute({ actor: user, timeZone, input: chosen });
  const errors = preview === null || preview.ok ? {} : impactFormErrors(preview.error, locale);
  const published = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone });
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const date = (value: string) => day.format(new Date(`${value}T12:00:00Z`));
  const base = `/${locale}/app/impact`;

  return (
    <section className="stack impact-page">
      <header className="page-hero card growth-hero">
        <div className="page-hero-text">
          <p className="profile-eyebrow">{t('skills.impactEyebrow')}</p>
          <h1>{t('skills.impactNav')}</h1>
          <p>{t('skills.impactIntro')}</p>
          {canManage ? null : (
            <p className="growth-private" data-testid="impact-view-only">
              {t('skills.impactViewOnly')}
            </p>
          )}
        </div>
      </header>
      {query.done === 'deleted' ? (
        <p className="notice" role="status">
          {t('skills.impactDone_deleted')}
        </p>
      ) : null}
      <section className="card stack" aria-labelledby="impact-steps-heading">
        <h2 id="impact-steps-heading">{t('skills.impactStepsTitle')}</h2>
        <ol className="project-steps">
          {steps.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ol>
      </section>

      {canManage ? (
        <ChooseImpactForm
          locale={locale}
          action={base}
          classes={classes}
          chosen={chosen}
          errors={errors}
        />
      ) : null}

      {chosen !== null && preview?.ok === true ? (
        <section
          id="impact-preview"
          className="stack impact-preview"
          aria-labelledby="impact-preview-heading"
          data-testid="impact-preview"
        >
          <div className="card stack impact-preview-head">
            <p className="profile-eyebrow">{t('skills.impactPreviewEyebrow')}</p>
            <h2 id="impact-preview-heading">{preview.value.title}</h2>
            <p className="hint">{t('skills.impactPreviewHint')}</p>
            <PublishImpactForm locale={locale} input={chosen} />
          </div>
          <ImpactReportBody locale={locale} content={preview.value} />
        </section>
      ) : null}

      <section className="stack" aria-labelledby="impact-list-heading">
        <h2 id="impact-list-heading">{t('skills.impactListTitle')}</h2>
        {reports.length === 0 ? (
          <p className="card muted">{t('skills.impactNone')}</p>
        ) : (
          <ul className="impact-list">
            {reports.map((report) => (
              <li key={report.id} className="card stack impact-item" data-testid="impact-item">
                <div className="pilot-head">
                  <div>
                    <h3>
                      <Link href={`${base}/${report.id}`}>{report.content.title}</Link>
                    </h3>
                    <p className="hint">
                      {t('skills.pilotDates', {
                        from: date(report.content.during.from),
                        to: date(report.content.during.to),
                      })}{' '}
                      ·{' '}
                      {t('skills.impactPublishedOn', {
                        date: published.format(report.publishedAt),
                      })}
                    </p>
                  </div>
                  <span className="badge impact-code-badge">{impactCode(report.fingerprint)}</span>
                </div>
                <p className="impact-badges">
                  {report.share === null ? null : (
                    <span className="badge impact-badge">{t('skills.impactSharedBadge')}</span>
                  )}
                  {report.inTotals ? (
                    <span className="badge impact-badge">{t('skills.impactInTotalsBadge')}</span>
                  ) : null}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
