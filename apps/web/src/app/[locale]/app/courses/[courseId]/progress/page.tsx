import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { courseHelpPercent, type ClassId, type CourseId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { AddStudentsStep, NextStep } from '../../../../../../components/next-step.tsx';
import { TableScroll } from '../../../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { formatPercent } from '../../../../../../server/gradebook-display.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../../_lib/time-zone.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; courseId: string }>;
  readonly searchParams: Promise<{ class?: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** How each student of a class is getting on with the course. Practice only, never a grade. */
export default async function CourseProgressPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { courseId } = await props.params;
  const chosen = (await props.searchParams).class;
  const { user } = await requireUser(locale);
  const found = await getAppContainer().getCourseProgress.execute({
    actor: user,
    courseId: courseId as CourseId,
    classId: chosen === undefined ? null : (chosen as ClassId),
  });
  if (!found.ok) notFound();
  const { course, classes, cls, students } = found.value;
  const page = `/${locale}/app/courses/${course.id}`;
  const day = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: await teacherTimeZone(),
  });
  const someHelp = students.some((student) => student.mayNeedHelp);

  return (
    <section className="stack">
      <p>
        <Link href={page}>← {course.title}</Link>
      </p>
      <h1>{t('courses.progressTitle')}</h1>
      <p>{t('courses.progressHint')}</p>
      {classes.length < 2 ? null : (
        <nav aria-label={t('courses.progressClass')}>
          <p className="actions">
            {classes.map(({ id, name }) => (
              <Link
                key={id}
                href={`${page}/progress?class=${encodeURIComponent(id)}`}
                className={id === cls?.id ? 'button' : 'button secondary'}
                aria-current={id === cls?.id ? 'page' : undefined}
              >
                {name}
              </Link>
            ))}
          </p>
        </nav>
      )}
      {cls === null ? (
        <NextStep
          text={t('courses.progressNotShared')}
          actions={[{ href: `${page}#share`, label: t('courses.share') }]}
        />
      ) : students.length === 0 ? (
        <AddStudentsStep locale={locale} classId={cls.id} />
      ) : (
        <>
          <h2>{cls.name}</h2>
          <TableScroll>
            <table>
              <thead>
                <tr>
                  <th scope="col">{t('courses.colStudent')}</th>
                  <th scope="col">{t('courses.colDone')}</th>
                  <th scope="col">{t('courses.colAverage')}</th>
                  <th scope="col">{t('courses.colNow')}</th>
                  <th scope="col">{t('courses.colLast')}</th>
                </tr>
              </thead>
              <tbody>
                {students.map(({ studentId, firstName, lastName, progress, mayNeedHelp }) => {
                  const { done, total } = progress;
                  const doneOf = t('courses.doneOf', { done, total });
                  return (
                    <tr key={studentId}>
                      <th scope="row">
                        {firstName} {lastName}
                      </th>
                      <td>
                        <progress max={Math.max(1, total)} value={done} aria-label={doneOf} />{' '}
                        {doneOf}
                      </td>
                      <td>
                        {progress.average === null ? '—' : formatPercent(progress.average, locale)}{' '}
                        {mayNeedHelp ? (
                          <span className="chip chip-help">{t('courses.mayNeedHelp')}</span>
                        ) : null}
                      </td>
                      <td>
                        {done === 0
                          ? t('courses.notStarted')
                          : progress.next === null
                            ? t('courses.allDone')
                            : progress.next.title}
                      </td>
                      <td>
                        {progress.lastActivity === null ? '—' : day.format(progress.lastActivity)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableScroll>
          {someHelp ? (
            <p className="hint">
              {t('courses.mayNeedHelp')}:{' '}
              {t('courses.mayNeedHelpHint', { percent: courseHelpPercent })}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
