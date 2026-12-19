import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ImpactReportId, SchoolId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { PrintButton } from '../../../../../../components/browser-helpers.tsx';
import {
  ImpactHeading,
  ImpactReportBody,
  ImpactSeal,
  ImpactSummary,
} from '../../../../../../components/impact-view.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; reportId: string }>;
  readonly searchParams: Promise<{ school?: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** TeacherHubPro 2.0: an impact report alone, ready to print or save as a PDF, with its seal. */
export default async function ImpactPrintPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { reportId } = await props.params;
  const { school: schoolParam } = await props.searchParams;
  const { user, school } = await requireUser(locale);
  const superAdmin = user.role === 'super_admin';
  if (!school.preview && !superAdmin) notFound();
  const asAdmin = superAdmin && schoolParam !== undefined;
  const found = await getAppContainer().getImpactReport.execute({
    actor: user,
    reportId: reportId as ImpactReportId,
    schoolId: asAdmin ? (schoolParam as SchoolId) : undefined,
  });
  if (!found.ok) notFound();
  const { report, verified, code } = found.value;
  const back = `/${locale}/app/impact/${report.id}${asAdmin ? `?school=${report.schoolId}` : ''}`;

  return (
    <section className="stack report impact-report impact-print">
      <p className="no-print">
        <Link href={back}>← {t('skills.impactBackToReport')}</Link>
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
    </section>
  );
}
