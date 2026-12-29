import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { StudentCourses } from '../../../../components/courses/student-courses.tsx';
import { StudentHomeworkList } from '../../../../components/homework.tsx';
import { ClassLiveBanner } from '../../../../components/live/class-live-banner.tsx';
import { StudentPathFocus } from '../../../../components/learning/path-focus.tsx';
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

/** A student's own page, opened from their personal link: no account, no password. */
export default async function StudentPortalPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { token } = await props.params;
  const app = getAppContainer();
  const portal = await app.openStudentLink.execute({ token });
  if (!portal.ok) {
    return (
      <main className="student-page">
        <p role="alert" className="alert">
          {'code' in portal.error && portal.error.code === 'consent_needed'
            ? t('consent.studentBlocked')
            : 'code' in portal.error && portal.error.code === 'plan_ended'
              ? t('errors.plan_ended')
              : t('student.notFound')}
        </p>
      </main>
    );
  }
  const { firstName, className, schoolName, assignments, games, homework } = portal.value;
  const live = await app.findClassLive.execute({ token });
  const learning = await app.listStudentPaths.execute({ token });
  const paths = learning.ok ? learning.value : [];
  const courses = await app.listStudentCourses.execute({ token });
  const helper = await app.openStudyHelper.execute({ token });
  const helperOpen = helper.ok && helper.value.open && helper.value.topics.length > 0;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });

  return (
    <main className="student-page stack">
      <p className="muted small">
        {schoolName} · {className}
      </p>
      <h1>{t('student.hello', { name: firstName })}</h1>
      <ClassLiveBanner locale={locale} token={token} live={live.ok ? live.value : null} />
      <StudentHomeworkList
        locale={locale}
        timeZone={await teacherTimeZone()}
        token={token}
        homework={homework}
      />
      <StudentCourses locale={locale} token={token} courses={courses.ok ? courses.value : []} />
      <h2>{t('student.assignments')}</h2>
      {assignments.length === 0 ? (
        <p>{t('student.empty')}</p>
      ) : (
        <ul className="list" aria-label={t('student.assignments')}>
          {assignments.map((assignment) => (
            <li key={assignment.id}>
              <Link href={`/${locale}/s/${token}/${assignment.id}`}>{assignment.title}</Link>{' '}
              <span className="chip">{t(`student.status_${assignment.status}`)}</span>
              {assignment.dueDate === null ? null : (
                <span className="muted small">
                  {' '}
                  {t('student.due', {
                    date: day.format(new Date(`${assignment.dueDate}T12:00:00Z`)),
                  })}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {paths.length === 0 ? null : (
        <>
          <h2>{t('learning.yourPaths')}</h2>
          <ul className="list" aria-label={t('learning.yourPaths')}>
            {paths.map((path) => (
              <li key={path.id} className="stack">
                <Link href={`/${locale}/s/${token}/learn/${path.id}`}>{path.title}</Link>
                {path.focus === null ? null : (
                  <StudentPathFocus locale={locale} focus={path.focus} />
                )}
                <progress
                  max={path.total}
                  value={path.done}
                  aria-label={t('learning.progressLabel', { done: path.done, total: path.total })}
                />
                <span className="muted small">
                  {t('learning.progressLabel', { done: path.done, total: path.total })}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      {helperOpen ? (
        <section className="card stack helper-home" aria-labelledby="helper-home-heading">
          <h2 id="helper-home-heading">{t('skills.helperNav')}</h2>
          <p className="hint">{t('skills.helperHomeHint')}</p>
          <p>
            <Link className="button" href={`/${locale}/s/${token}/helper`}>
              {t('skills.helperOpen')}
            </Link>
          </p>
        </section>
      ) : null}
      {games.length === 0 ? null : (
        <>
          <h2>{t('student.games')}</h2>
          <ul className="list" aria-label={t('student.games')}>
            {games.map((game) => (
              <li key={game.id}>
                <Link href={`/${locale}/s/${token}/games/${game.id}`}>{game.title}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
