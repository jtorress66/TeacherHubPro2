import type { Metadata } from 'next';
import Link from 'next/link';
import type { CourseId, CourseLessonId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { CourseLessonView } from '../../../../../../../components/courses/lesson-view.tsx';
import { CourseClosed } from '../../../../../../../components/courses/student-courses.tsx';
import { getAppContainer } from '../../../../../../../container.ts';
import { localeFrom, type LocaleParams } from '../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; token: string; courseId: string; lessonId: string }>;
};

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'TeacherHubPro',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/** One lesson of a student's course, from their own link. */
export default async function StudentCourseLessonPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { token, courseId, lessonId } = await props.params;
  const home = `/${locale}/s/${token}`;
  const found = await getAppContainer().openStudentCourseLesson.execute({
    token,
    courseId: courseId as CourseId,
    lessonId: lessonId as CourseLessonId,
  });
  if (!found.ok) return <CourseClosed locale={locale} homeHref={home} />;
  const view = found.value;
  const course = `${home}/courses/${view.courseId}`;
  const items = view.items.map((item) => ({
    kind: item.kind,
    id: item.id,
    title: item.title,
    status: item.kind === 'assignment' ? item.status : null,
    href: {
      presentation: `${course}/${view.lessonId}/slides/${item.id}`,
      assignment: `${home}/${item.id}`,
      game: `${home}/games/${item.id}`,
    }[item.kind],
  }));

  return (
    <main className="student-page stack">
      <p>
        <Link href={course} lang={view.language}>
          ← {view.courseTitle}
        </Link>
      </p>
      <p className="muted">
        {t('courses.student.lessonOf', { n: view.number, total: view.total })} ·{' '}
        {t('courses.student.minutesShort', { minutes: view.lesson.minutes })}
        {view.done ? (
          <>
            {' '}
            <span className="chip chip-done">
              {t('courses.student.done')}
              {view.best === null ? null : ` · ${String(view.best)}%`}
            </span>
          </>
        ) : null}
      </p>
      <CourseLessonView
        // Each lesson starts its questions again.
        key={view.lessonId}
        locale={locale}
        language={view.language}
        lesson={view.lesson}
        items={items}
        pictures={`/api/s/${token}/courses/${view.courseId}/pictures`}
        student={{ token, courseId: view.courseId, lessonId: view.lessonId }}
        courseHref={course}
      />
    </main>
  );
}
