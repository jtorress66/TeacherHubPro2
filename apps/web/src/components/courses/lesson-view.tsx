import Link from 'next/link';
import { plainText, type Language } from '@thp/domain';
import type { LearnerCourseLesson } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';
import { ReadAloud } from '../read-aloud.tsx';
import { FinishLesson } from './finish-lesson.tsx';
import { LessonReading } from './lesson-reading.tsx';

/** A presentation, assignment or game to open; without an address in the teacher's preview. */
export interface LessonLink {
  readonly kind: 'presentation' | 'assignment' | 'game';
  readonly id: string;
  readonly title: string;
  readonly href: string | null;
  readonly status: 'todo' | 'submitted' | 'graded' | null;
}

/** Everything a student does in a lesson: read, open what it asks for, and finish it. */
export function CourseLessonView(props: {
  readonly locale: Locale;
  readonly language: Language;
  readonly lesson: LearnerCourseLesson;
  readonly items: readonly LessonLink[];
  readonly pictures: string;
  readonly student: {
    readonly token: string;
    readonly courseId: string;
    readonly lessonId: string;
  } | null;
  readonly courseHref: string;
}) {
  const { locale, language, lesson, items } = props;
  const t = createTranslator(locale);
  const words = lesson.parts
    .flatMap((part) => (part.kind === 'text' ? [plainText(part.text)] : []))
    .join('\n\n');
  return (
    <div className="stack">
      <h1 lang={language}>{lesson.title}</h1>
      {lesson.objective === null ? null : (
        <p className="course-goal">
          <strong>{t('courses.student.goal')}:</strong>{' '}
          <span lang={language}>{lesson.objective}</span>
        </p>
      )}
      {words === '' ? null : (
        <div className="button-row">
          <ReadAloud locale={locale} language={language} text={words} />
        </div>
      )}
      <div lang={language}>
        <LessonReading locale={locale} parts={lesson.parts} pictures={props.pictures} />
      </div>
      {items.length === 0 ? null : (
        <>
          <h2>{t('courses.student.alsoDo')}</h2>
          <ul className="course-items" aria-label={t('courses.student.alsoDo')}>
            {items.map((item) => (
              <li key={`${item.kind}-${item.id}`}>
                <span className="chip">{t(`courses.kind_${item.kind}`)}</span>
                <span className="course-item-title">
                  {item.href === null ? item.title : <Link href={item.href}>{item.title}</Link>}
                </span>
                {item.status === null ? null : (
                  <span className="muted small">{t(`courses.student.status_${item.status}`)}</span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <FinishLesson
        locale={locale}
        checks={lesson.checks}
        pictures={props.pictures}
        student={props.student}
        courseHref={props.courseHref}
      />
      {lesson.sources.length === 0 ? null : (
        <section className="course-sources" aria-labelledby="learn-more">
          <h2 id="learn-more">{t('courses.student.learnMore')}</h2>
          <ul>
            {lesson.sources.map((source) => (
              <li key={`${source.title}-${source.url ?? ''}`} lang={language}>
                {source.url === null ? (
                  source.title
                ) : (
                  <a href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.title}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
