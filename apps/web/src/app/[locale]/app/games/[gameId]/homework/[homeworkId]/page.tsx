import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { GameHomeworkId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { HomeworkButtons } from '../../../../../../../components/homework.tsx';
import { LocalTime } from '../../../../../../../components/local-time.tsx';
import { TableScroll } from '../../../../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../../../../container.ts';
import { requireUser } from '../../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; gameId: string; homeworkId: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** One homework: who is done, late or not started, and the questions most students missed. */
export default async function HomeworkProgressPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { gameId, homeworkId } = await props.params;
  const { user } = await requireUser(locale);
  const progress = await getAppContainer().getHomeworkProgress.execute({
    actor: user,
    homeworkId: homeworkId as GameHomeworkId,
  });
  if (!progress.ok || progress.value.homework.gameId !== gameId) notFound();
  const { homework, gameTitle, state, students, mostMissed } = progress.value;
  const timeZone = await teacherTimeZone();
  const time = (at: Date) => (
    <LocalTime iso={at.toISOString()} locale={locale} timeZone={timeZone} />
  );

  return (
    <section className="stack">
      <p>
        <Link href={`/${locale}/app/games/${gameId}#homework-heading`}>
          {t('homework.backToGame')}
        </Link>
      </p>
      <h1>{t('homework.progressTitle', { title: gameTitle })}</h1>
      <p>
        <strong>{t('homework.dueDate')}:</strong> {time(homework.dueAt)}{' '}
        <span className="chip">{t(`homework.state_${state}`)}</span>
      </p>
      <HomeworkButtons
        locale={locale}
        gameId={gameId}
        homeworkId={homework.id}
        state={state}
        back="progress"
      />
      <p className="hint">{t('homework.closeHint')}</p>

      <h2>{t('homework.students')}</h2>
      {students.length === 0 ? (
        <p>{t('homework.noStudents')}</p>
      ) : (
        <TableScroll>
          <table className="table" aria-label={t('homework.students')}>
            <thead>
              <tr>
                <th scope="col">{t('homework.student')}</th>
                <th scope="col">{t('homework.status')}</th>
                <th scope="col">{t('homework.tries')}</th>
                <th scope="col">{t('homework.best')}</th>
                <th scope="col">{t('homework.firstPlayed')}</th>
              </tr>
            </thead>
            <tbody>
              {students.map((row) => (
                <tr key={row.studentId}>
                  <td>
                    {row.name}
                    {row.adapted ? (
                      <>
                        {' '}
                        <span className="chip">{t('skills.versionsMarker')}</span>
                      </>
                    ) : null}
                  </td>
                  <td>{t(`homework.status_${row.status}`)}</td>
                  <td>{row.attempts}</td>
                  <td>{row.bestPercent === null ? '—' : `${String(row.bestPercent)}%`}</td>
                  <td>{row.firstPlayedAt === null ? '—' : time(row.firstPlayedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}

      <h2>{t('homework.mostMissed')}</h2>
      <p className="hint">{t('homework.mostMissedHint')}</p>
      {mostMissed.length === 0 ? (
        <p>{t('homework.noneMissed')}</p>
      ) : (
        <ol className="list" aria-label={t('homework.mostMissed')}>
          {mostMissed.map((row, index) => (
            <li key={index}>
              {row.label}{' '}
              <span className="chip">{t('homework.missedBy', { count: row.students })}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
