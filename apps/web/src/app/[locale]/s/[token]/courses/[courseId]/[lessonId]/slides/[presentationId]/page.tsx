import type { Metadata } from 'next';
import Link from 'next/link';
import type { CourseId, CourseLessonId, PresentationId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { CourseClosed } from '../../../../../../../../../components/courses/student-courses.tsx';
import { SlideView } from '../../../../../../../../../components/slide-view.tsx';
import { getAppContainer } from '../../../../../../../../../container.ts';
import { localeFrom, type LocaleParams } from '../../../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{
    locale: string;
    token: string;
    courseId: string;
    lessonId: string;
    presentationId: string;
  }>;
};

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'TeacherHubPro',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

/** The slides a lesson opens, one below the other, to read at the student's own pace. */
export default async function StudentSlidesPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { token, courseId, lessonId, presentationId } = await props.params;
  const home = `/${locale}/s/${token}`;
  const found = await getAppContainer().openStudentCourseSlides.execute({
    token,
    courseId: courseId as CourseId,
    lessonId: lessonId as CourseLessonId,
    presentationId: presentationId as PresentationId,
  });
  if (!found.ok) return <CourseClosed locale={locale} homeHref={home} />;
  const { title, theme, language, slides } = found.value;
  const back = `${home}/courses/${courseId}/${lessonId}`;

  return (
    <main className="student-page stack">
      <p>
        <Link href={back}>← {t('courses.student.slidesDone')}</Link>
      </p>
      <h1 lang={language ?? undefined}>{title}</h1>
      <ol className="student-slides">
        {slides.map((slide, i) => (
          <li key={i}>
            <p className="muted small">
              {t('courses.student.slideOf', { n: i + 1, total: slides.length })}
            </p>
            <SlideView locale={locale} slide={slide} theme={theme} lang={language} />
          </li>
        ))}
      </ol>
      <p>
        <Link className="button accent" href={back}>
          {t('courses.student.slidesDone')}
        </Link>
      </p>
    </main>
  );
}
