import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { NextStep } from '../../../../components/next-step.tsx';
import { getAppContainer } from '../../../../container.ts';
import { subjectAndGrade } from '../../../../server/course-view.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** The teacher's courses, last changed first, and the button to start one. */
export default async function CoursesPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { user } = await requireUser(locale);
  const courses = await getAppContainer().listCourses.execute({ actor: user });
  const base = `/${locale}/app/courses`;

  return (
    <section className="stack">
      <h1>{t('courses.title')}</h1>
      <p>{t('courses.intro')}</p>
      <p className="hint">{t('courses.difference')}</p>
      {courses.length === 0 ? (
        <NextStep
          text={t('courses.empty')}
          actions={[{ href: `${base}/new`, label: t('courses.create') }]}
        />
      ) : (
        <>
          <p>
            <Link className="button" href={`${base}/new`}>
              {t('courses.create')}
            </Link>
          </p>
          <ul className="course-list" aria-label={t('courses.title')}>
            {courses.map((course) => (
              <li key={course.id} className="card">
                <h2>
                  <Link href={`${base}/${course.id}`}>{course.title}</Link>
                </h2>
                <p className="muted">{subjectAndGrade(locale, course)}</p>
                <p>{t('courses.lessonsReady', { ready: course.ready, total: course.lessons })}</p>
                <p>
                  <span className={course.classIds.length === 0 ? 'chip' : 'chip chip-done'}>
                    {course.classIds.length === 0
                      ? t('courses.notShared')
                      : t('courses.sharedWith', { count: course.classIds.length })}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
