import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ConsentRequestId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { RemindForm } from '../../../../../components/consent-forms.tsx';
import { TableScroll } from '../../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { formatDate } from '../../../../../server/lesson-plan-display.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; requestId: string }>;
};

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return { title: createTranslator(await localeFrom(props))('consent.pageTitle') };
}

/**
 * The answers to one request: every student it is for (that this person may see), their
 * family's newest answer and signature, reminders, and the full record of answers.
 */
export default async function ConsentAnswersPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const { requestId } = await props.params;
  const found = await getAppContainer().getConsentAnswers.execute({
    actor: user,
    requestId: requestId as ConsentRequestId,
  });
  if (!found.ok) notFound();
  const { request, rows, counts, history } = found.value;
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: await teacherTimeZone(),
  });
  const names = new Map(
    rows.map((row) => [
      row.student.id as string,
      `${row.student.firstName} ${row.student.lastName}`,
    ]),
  );
  const title = t('consent.answersTitle', { title: request.title });

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/consent`}>{t('consent.back')}</Link>
      </p>
      <h1>{title}</h1>
      <p>
        <span className="badge">{t(`consent.badge_${request.kind}`)}</span>
        {request.dueDate === null
          ? null
          : ` ${t('consent.dueOn', { date: formatDate(request.dueDate, locale) })}`}
      </p>
      <p className="announcement-body">{request.details}</p>
      <p className="live-standing" data-testid="consent-counts">
        {t('consent.counts', counts)}
      </p>
      <p>{t('consent.answersIntro')}</p>
      <TableScroll>
        <table className="roster" aria-label={title}>
          <thead>
            <tr>
              <th scope="col">{t('consent.col_student')}</th>
              <th scope="col">{t('schoolExport.col_class')}</th>
              <th scope="col">{t('consent.col_answer')}</th>
              <th scope="col">{t('consent.col_signedBy')}</th>
              <th scope="col">{t('consent.col_reminder')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ student, className, latest, status }) => {
              const name = `${student.firstName} ${student.lastName}`;
              return (
                <tr key={student.id} data-testid="consent-row">
                  <th scope="row">{name}</th>
                  <td>{className}</td>
                  <td>{t(`consent.status_${status}`)}</td>
                  <td>
                    {latest === null ? (
                      '—'
                    ) : (
                      <>
                        {latest.signedName}
                        <br />
                        <span className="hint">{when.format(latest.answeredAt)}</span>
                      </>
                    )}
                  </td>
                  <td>
                    {status !== 'waiting' ? null : student.parentEmail === null ? (
                      <span className="hint">{t('consent.noEmail')}</span>
                    ) : (
                      <RemindForm
                        locale={locale}
                        requestId={request.id}
                        studentId={student.id}
                        studentName={name}
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableScroll>
      <div className="card stack">
        <p className="hint">{t('consent.remindHint')}</p>
        <RemindForm locale={locale} requestId={request.id} />
        <p>
          <a
            className="button secondary"
            href={`/api/consent/${request.id}?locale=${locale}`}
            data-testid="consent-download"
          >
            {t('consent.download')}
          </a>
        </p>
      </div>

      <section className="stack" aria-labelledby="consent-history-heading">
        <h2 id="consent-history-heading">{t('consent.historyHeading')}</h2>
        <p className="hint">{t('consent.historyIntro')}</p>
        {history.length === 0 ? (
          <p className="muted">{t('consent.historyNone')}</p>
        ) : (
          <ul className="list" aria-label={t('consent.historyHeading')}>
            {history.map((answer) => (
              <li key={answer.id}>
                {when.format(answer.answeredAt)} · {names.get(answer.studentId) ?? ''} ·{' '}
                {t(`consent.status_${answer.decision}`)} · {answer.signedName}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
