import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sightings, type ClassId, type StudentId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { PrintButton } from '../../../../../../../../../components/browser-helpers.tsx';
import { TableScroll } from '../../../../../../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../../../../../../container.ts';
import { formatDate } from '../../../../../../../../../server/lesson-plan-display.ts';
import { requireUser } from '../../../../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; classId: string; studentId: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** The teacher's own entries about a student on one page, for a meeting they choose to print it for. */
export default async function PrintObservationsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { classId, studentId } = await props.params;
  const { user } = await requireUser(locale);
  const found = await getAppContainer().getObservations.execute({
    actor: user,
    classId: classId as ClassId,
    studentId: studentId as StudentId,
    timeZone: await teacherTimeZone(),
  });
  if (!found.ok) notFound();
  const { student, cls, observations } = found.value;
  const [latest, earliest] = [observations[0], observations.at(-1)];
  if (latest === undefined || earliest === undefined) notFound();
  const seen = sightings
    .map((sighting) => ({
      sighting,
      times: observations.filter((entry) => entry.sightings.includes(sighting)).length,
    }))
    .filter(({ times }) => times > 0)
    .sort((a, b) => b.times - a.times);

  return (
    <article className="stack observation-print">
      <p className="actions no-print">
        <Link href={`/${locale}/app/classes/${classId}/students/${studentId}?tab=observations`}>
          ← {t('observe.back')}
        </Link>
        <PrintButton locale={locale} />
      </p>
      <p className="hint no-print">{t('observe.summaryShare')}</p>
      <header>
        <p className="profile-eyebrow">{t('observe.summaryTitle')}</p>
        <h1>
          {student.firstName} {student.lastName}
        </h1>
        <p className="muted">
          {cls.name} · {t('observe.summaryBy', { name: user.name })} ·{' '}
          {t('observe.summaryPeriod', {
            from: formatDate(earliest.seenOn, locale),
            to: formatDate(latest.seenOn, locale),
          })}
        </p>
        <p className="notice">{t('observe.summaryNote')}</p>
      </header>
      <section className="stack" aria-labelledby="seen-heading">
        <h2 id="seen-heading">{t('observe.summarySeen')}</h2>
        <ul className="tried-list" aria-label={t('observe.summarySeen')}>
          {seen.map(({ sighting, times }) => (
            <li key={sighting}>
              <span>{t(`observe.sighting_${sighting}`)}</span>{' '}
              <strong>{t('observe.times', { count: times })}</strong>
            </li>
          ))}
        </ul>
      </section>
      <TableScroll>
        <table className="table" aria-label={t('observe.summaryTitle')}>
          <thead>
            <tr>
              <th scope="col">{t('observe.colDate')}</th>
              <th scope="col">{t('observe.colSeen')}</th>
              <th scope="col">{t('observe.colDetail')}</th>
              <th scope="col">{t('observe.colTried')}</th>
              <th scope="col">{t('observe.colHelped')}</th>
            </tr>
          </thead>
          <tbody>
            {[...observations].reverse().map((entry) => (
              <tr key={entry.id}>
                <th scope="row">{formatDate(entry.seenOn, locale)}</th>
                <td>{entry.sightings.map((one) => t(`observe.sighting_${one}`)).join('; ')}</td>
                <td>
                  {[
                    entry.setting === null ? null : t(`observe.setting_${entry.setting}`),
                    entry.detail,
                  ]
                    .filter((part) => part !== null)
                    .join('. ') || '—'}
                </td>
                <td>{entry.tried === null ? '—' : t(`skills.support_${entry.tried}`)}</td>
                <td>{entry.helped === null ? '—' : t(`observe.helped_${entry.helped}`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </article>
  );
}
