import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CourseId, CourseLessonId } from '@thp/domain';
import { learnerCourseLesson } from '@thp/application';
import { createTranslator } from '@thp/i18n';
import { CourseLessonView } from '../../../../../../../../components/courses/lesson-view.tsx';
import { teacherPictureBase } from '../../../../../../../../components/courses/picture-base.ts';
import { getAppContainer } from '../../../../../../../../container.ts';
import { requireUser } from '../../../../../../../_lib/auth.ts';
import { localeFrom, type LocaleParams } from '../../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; courseId: string; lessonId: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** The lesson exactly as students see it, before (or after) it is ready. Nothing is saved. */
export default async function LessonPreviewPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { courseId, lessonId } = await props.params;
  const { user } = await requireUser(locale);
  const found = await getAppContainer().getCourseLesson.execute({
    actor: user,
    courseId: courseId as CourseId,
    lessonId: lessonId as CourseLessonId,
  });
  if (!found.ok) notFound();
  const { course, lesson, materials } = found.value;
  const page = `/${locale}/app/courses/${course.id}/lessons/${lesson.id}`;
  const items = lesson.items.flatMap((item) => {
    const material = materials.find((one) => one.kind === item.kind && one.id === item.id);
    return material === undefined
      ? []
      : [{ kind: item.kind, id: item.id, title: material.title, href: null, status: null }];
  });

  return (
    <section className="stack">
      <p>
        <Link className="button secondary" href={page}>
          ← {t('courses.previewBack')}
        </Link>
      </p>
      <p className="notice">{t('courses.previewNote')}</p>
      <div className="card student-page course-preview">
        <CourseLessonView
          locale={locale}
          language={course.language}
          lesson={learnerCourseLesson(lesson)}
          items={items}
          pictures={teacherPictureBase}
          student={null}
          courseHref={page}
        />
      </div>
    </section>
  );
}
