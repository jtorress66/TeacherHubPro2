import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ClassId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { CommentForm } from '../../../../../../components/gradebook-forms.tsx';
import { ProgressSendForm } from '../../../../../../components/progress-forms.tsx';
import { AddStudentsStep } from '../../../../../../components/next-step.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { formatPercent } from '../../../../../../server/gradebook-display.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; classId: string }> };

export const metadata: Metadata = { title: 'TeacherHubPro' };

export default async function ReportCardsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId } = await props.params;
  const { user } = await requireUser(locale);
  const found = await getAppContainer().getReportCards.execute({
    actor: user,
    classId: classId as ClassId,
  });
  if (!found.ok) notFound();
  const { cls, cards } = found.value;
  const base = `/${locale}/app/classes/${cls.id}`;
  const pdf = `${base}/report-cards/pdf`;
  const editable = cls.archivedAt === null;
  const batches = await getAppContainer().listProgressBatches.execute({
    actor: user,
    classId: cls.id,
  });
  const sentOn = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: await teacherTimeZone(),
  });

  return (
    <section className="stack">
      <p>
        <Link href={`${base}/gradebook`}>← {t('gradebook.back')}</Link>
      </p>
      <h1>
        {t('reportCards.title')}: {cls.name}
      </h1>
      <p className="muted">{t('reportCards.intro')}</p>
      {cards.length === 0 ? (
        <AddStudentsStep
          locale={locale}
          classId={cls.id}
          archived={cls.archivedAt !== null}
          text={t('reportCards.noStudents')}
        />
      ) : (
        <>
          <p>
            <a href={pdf} className="button" download data-testid="download-all">
              {t('reportCards.downloadAll', { count: cards.length })}
            </a>{' '}
            <Link href={`${base}/report-cards/print`} className="button secondary">
              {t('reportCards.printAll')}
            </Link>
          </p>
          <ul className="card-list">
            {cards.map(({ student, summary, comment }) => {
              const name = `${student.firstName} ${student.lastName}`;
              return (
                <li key={student.id} className="card stack" data-testid="report-card">
                  <h2>
                    {student.lastName}, {student.firstName}{' '}
                    <span className="muted">
                      {formatPercent(summary.overall, locale)}
                      {summary.letter ? ` (${summary.letter})` : ''}
                    </span>
                  </h2>
                  <CommentForm
                    locale={locale}
                    classId={cls.id}
                    studentId={student.id}
                    name={name}
                    comment={comment}
                    editable={editable}
                  />
                  <p>
                    <a
                      href={`${pdf}?student=${encodeURIComponent(student.id)}`}
                      className="button secondary"
                      download
                      aria-label={t('reportCards.downloadFor', { name })}
                    >
                      {t('reportCards.download')}
                    </a>
                  </p>
                </li>
              );
            })}
          </ul>
          <section className="card stack" aria-labelledby="progress-heading">
            <h2 id="progress-heading">{t('progress.heading')}</h2>
            <p className="muted">{t('progress.intro')}</p>
            {editable ? <ProgressSendForm locale={locale} classId={cls.id} /> : null}
            {!batches.ok || batches.value.length === 0 ? (
              <p className="muted">{t('progress.none')}</p>
            ) : (
              <ul className="list" aria-label={t('progress.heading')}>
                {batches.value.map((batch) => (
                  <li key={batch.batchId} data-testid="progress-batch">
                    <strong>{batch.title}</strong>{' '}
                    <span className="muted">
                      {t('progress.sentOn', { date: sentOn.format(batch.sentAt) })} ·{' '}
                      {t('progress.counts', { signed: batch.signed, waiting: batch.waiting })}
                    </span>{' '}
                    <Link
                      href={`${base}/progress/${batch.batchId}`}
                      aria-label={t('progress.openLabel', { title: batch.title })}
                    >
                      {t('progress.open')}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </section>
  );
}
