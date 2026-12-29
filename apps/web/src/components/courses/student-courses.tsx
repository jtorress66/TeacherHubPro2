import Link from 'next/link';
import type { StudentCourseSummary } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';

/** The courses on a student's page: how far they are, and one button to go on. */
export function StudentCourses(props: {
  readonly locale: Locale;
  readonly token: string;
  readonly courses: readonly StudentCourseSummary[];
}) {
  const { locale, token, courses } = props;
  const t = createTranslator(locale);
  if (courses.length === 0) return null;
  return (
    <section className="stack" aria-labelledby="your-courses">
      <h2 id="your-courses">{t('courses.student.yours')}</h2>
      {courses.map((course) => {
        const page = `/${locale}/s/${token}/courses/${course.id}`;
        const doneOf = t('courses.doneOf', { done: course.done, total: course.total });
        return (
          <article key={course.id} className="card stack student-course">
            <h3 lang={course.language}>
              <Link href={page}>{course.title}</Link>
            </h3>
            <div>
              <progress max={course.total} value={course.done} aria-label={doneOf} />
              <p className="muted small">{doneOf}</p>
            </div>
            <p>
              {course.next === null ? (
                <>
                  <strong>{t('courses.student.finished')}</strong>{' '}
                  <Link href={page}>{t('courses.student.openCourse')}</Link>
                </>
              ) : (
                <Link className="button accent" href={`${page}/${course.next.id}`}>
                  {t(course.done === 0 ? 'courses.student.start' : 'courses.student.continue', {
                    title: course.next.title,
                  })}
                </Link>
              )}
            </p>
          </article>
        );
      })}
    </section>
  );
}

/** What a student sees when a course or lesson is not open to them: why, and the way back. */
export function CourseClosed(props: { readonly locale: Locale; readonly homeHref: string }) {
  const t = createTranslator(props.locale);
  return (
    <main className="student-page stack">
      <p role="alert" className="alert">
        {t('courses.student.closed')}
      </p>
      <p>
        <Link className="button" href={props.homeHref}>
          {t('courses.student.backHome')}
        </Link>
      </p>
    </main>
  );
}
