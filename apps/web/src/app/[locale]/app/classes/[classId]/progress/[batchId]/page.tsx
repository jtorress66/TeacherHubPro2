import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ClassId, ProgressBatchId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { ProgressRemindForm } from '../../../../../../../components/progress-forms.tsx';
import { TableScroll } from '../../../../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../../../../container.ts';
import { requireUser } from '../../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; classId: string; batchId: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** One sending of progress reports: who has signed, with the name and time, and who is waiting. */
export default async function ProgressBatchPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId, batchId } = await props.params;
  const { user } = await requireUser(locale);
  const found = await getAppContainer().getProgressBatch.execute({
    actor: user,
    classId: classId as ClassId,
    batchId: batchId as ProgressBatchId,
  });
  if (!found.ok) notFound();
  const { title, sentAt, rows } = found.value;
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: await teacherTimeZone(),
  });
  const waiting = rows.filter((row) => row.report.signedAt === null).length;

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/classes/${classId}/report-cards`}>← {t('progress.back')}</Link>
      </p>
      <h1>{title}</h1>
      <p className="muted">
        {t('progress.sentOn', { date: when.format(sentAt) })} ·{' '}
        {t('progress.counts', { signed: rows.length - waiting, waiting })}
      </p>
      <TableScroll>
        <table className="table" aria-label={title}>
          <thead>
            <tr>
              <th scope="col">{t('consent.col_student')}</th>
              <th scope="col">{t('consent.col_answer')}</th>
              <th scope="col">{t('consent.col_signedBy')}</th>
              <th scope="col">{t('progress.col_signed')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ student, report }) => (
              <tr key={report.id}>
                <th scope="row">
                  {student.lastName}, {student.firstName}
                </th>
                <td>
                  {report.signedAt === null
                    ? `⏳ ${t('progress.status_waiting')}`
                    : `✅ ${t('progress.status_signed')}`}
                </td>
                <td>{report.signedName ?? ''}</td>
                <td>{report.signedAt === null ? '' : when.format(report.signedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      {waiting > 0 ? (
        <ProgressRemindForm locale={locale} classId={classId} batchId={batchId} />
      ) : null}
      <p>
        <a
          className="button secondary"
          href={`/api/progress/${classId}/${batchId}?locale=${locale}`}
          download
        >
          {t('progress.download')}
        </a>
      </p>
    </section>
  );
}
