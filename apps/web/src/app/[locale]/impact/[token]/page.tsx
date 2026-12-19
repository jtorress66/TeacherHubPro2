import type { Metadata } from 'next';
import { createTranslator } from '@thp/i18n';
import { PrintButton } from '../../../../components/browser-helpers.tsx';
import {
  ImpactHeading,
  ImpactReportBody,
  ImpactSeal,
  ImpactSummary,
} from '../../../../components/impact-view.tsx';
import { getAppContainer } from '../../../../container.ts';
import { teacherTimeZone } from '../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; token: string }> };

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'TeacherHubPro',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/**
 * A school's impact report, opened from the share link it gave someone, without signing in:
 * read-only, frozen, with its seal. Counts only; no student is ever named.
 */
export default async function SharedImpactPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { token } = await props.params;
  const found = await getAppContainer().viewSharedImpactReport.execute({ token });
  if (!found.ok) {
    return (
      <main className="student-page">
        <p role="alert" className="alert">
          {'code' in found.error && found.error.code === 'plan_ended'
            ? t('errors.plan_ended')
            : t('skills.impactSharedNotFound')}
        </p>
      </main>
    );
  }
  const { report, verified, code } = found.value;
  return (
    <main className="student-page stack report impact-report impact-shared">
      <p className="impact-shared-banner">
        <strong>{t('skills.impactSharedTitle')}</strong>{' '}
        {t('skills.impactSharedBy', { school: report.content.schoolName })}
      </p>
      <ImpactHeading
        locale={locale}
        content={report.content}
        publishedAt={report.publishedAt}
        timeZone={await teacherTimeZone()}
      />
      <div className="no-print">
        <PrintButton locale={locale} />
      </div>
      <ImpactSeal
        locale={locale}
        code={code}
        fingerprint={report.fingerprint}
        verified={verified}
      />
      {report.summary === null ? null : <ImpactSummary locale={locale} summary={report.summary} />}
      <ImpactReportBody locale={locale} content={report.content} />
    </main>
  );
}
