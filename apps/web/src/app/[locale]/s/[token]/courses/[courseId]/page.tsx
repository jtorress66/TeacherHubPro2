import type { Metadata } from 'next';
import Link from 'next/link';
import type { CourseId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { CourseClosed } from '../../../../../../components/courses/student-courses.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; token: string; courseId: string }>;
};

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'TeacherHubPro',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/** A student's course: its units and lessons, what they finished and where to go on. */
export default async function StudentCoursePage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { token, courseId } = await props.params;
  const home = `/${locale}/s/${token}`;
  const found = await getAppContainer().openStudentCourse.execute({
    token,
    courseId: courseId as CourseId,
  });
  if (!found.ok) return <CourseClosed locale={locale} homeHref={home} />;
  const course = found.value;
  const page = `${home}/courses/${course.id}`;
  const doneOf = t('courses.doneOf', { done: course.done, total: course.total });

  return (
    <main className="student-page stack">
      <p>
        <Link href={home}>← {t('courses.student.backHome')}</Link>
      </p>
      <h1 lang={course.language}>{course.title}</h1>
      {course.description === null ? null : <p lang={course.language}>{course.description}</p>}
      <div>
        <progress max={course.total} value={course.done} aria-label={doneOf} />
        <p className="muted">{doneOf}</p>
      </div>
      {course.next === null ? (
        <p className="notice">{t('courses.student.finished')}</p>
      ) : (
        <p>
          <Link className="button accent large" href={`${page}/${course.next.id}`}>
            {t(course.done === 0 ? 'courses.student.start' : 'courses.student.continue', {
              title: course.next.title,
            })}
          </Link>
        </p>
      )}
      {course.units.map((unit, u) => (
        <section key={u} className="stack" aria-labelledby={`unit-${String(u)}`}>
          <h2 id={`unit-${String(u)}`} lang={course.language}>
            {unit.title}
          </h2>
          <ol className="student-lessons" aria-labelledby={`unit-${String(u)}`}>
            {unit.lessons.map((lesson) => (
              <li key={lesson.id} className={lesson.done ? 'is-done' : undefined}>
                <span className="lesson-mark" aria-hidden="true">
                  {lesson.done ? '✓' : ''}
                </span>
                <span className="course-item-title">
                  {lesson.locked ? (
                    <span lang={course.language}>{lesson.title}</span>
                  ) : (
                    <Link href={`${page}/${lesson.id}`} lang={course.language}>
                      {lesson.title}
                    </Link>
                  )}
                  <span className="muted small">
                    {lesson.locked
                      ? t('courses.student.locked')
                      : t('courses.student.minutesShort', { minutes: lesson.minutes })}
                  </span>
                </span>
                {lesson.done ? (
                  <span className="chip chip-done">
                    {t('courses.student.done')}
                    {lesson.best === null ? null : ` · ${String(lesson.best)}%`}
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </main>
  );
}
