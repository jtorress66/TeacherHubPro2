import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  hasContent,
  picturesMonthlyAllowance,
  sourcesMonthlyAllowance,
  type CourseId,
  type CourseLessonId,
} from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import {
  AddSourceForm,
  FindSourcesForm,
  WriteLessonButton,
} from '../../../../../../../components/courses/course-forms.tsx';
import { LessonEditor } from '../../../../../../../components/courses/lesson-editor.tsx';
import { Fold } from '../../../../../../../components/fold.tsx';
import { Hidden } from '../../../../../../../components/form-fields.tsx';
import { SeoRefreshProgress } from '../../../../../../../components/seo-forms.tsx';
import { TrialAiNotice } from '../../../../../../../components/trial-ai-notice.tsx';
import { getAppContainer } from '../../../../../../../container.ts';
import { lessonState } from '../../../../../../../server/course-view.ts';
import { courseStandardsOptions } from '../../../../../../../server/plan-standards-options.ts';
import { requireUser } from '../../../../../../_lib/auth.ts';
import { removeSourceAction } from '../../../../../../_lib/course-actions.ts';
import { localeFrom, type LocaleParams } from '../../../../../locale-param.ts';

type Props = LocaleParams & {
  readonly params: Promise<{ locale: string; courseId: string; lessonId: string }>;
};

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** One lesson: AI writes it or the teacher does, then it is checked, sourced and said ready. */
export default async function CourseLessonPage(props: Props) {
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
  const { course, lesson, writing, searching, materials, previous, next, left, book } = found.value;
  const page = `/${locale}/app/courses/${course.id}`;
  const lessonHref = (id: string) => `${page}/lessons/${id}`;
  const state = lessonState(lesson, new Date());
  const isFull = hasContent(lesson);
  const { sources } = lesson;
  const all = [
    ...sources.found.map((source) => ({ from: 'found' as const, ...source })),
    ...sources.own.map((source) => ({ from: 'own' as const, site: null, ...source })),
  ];
  const place = { locale, courseId: course.id, lessonId: lesson.id };

  return (
    <section className="stack">
      <p>
        <Link href={page}>← {course.title}</Link>
      </p>
      <header className="stack">
        <p className="muted">{found.value.unitTitle}</p>
        <h1>{lesson.title}</h1>
        <p>
          <span className={`chip course-state course-state-${state}`}>
            {t(`courses.state_${state}`)}
          </span>
        </p>
      </header>
      <TrialAiNotice locale={locale} />
      {writing === 'working' ? (
        <SeoRefreshProgress
          locale={locale}
          refreshing
          message={t('courses.writing')}
          intervalMs={3000}
        />
      ) : (
        <>
          {writing === 'failed' ? (
            <p role="alert" className="alert">
              {t('courses.writeFailed')}
            </p>
          ) : null}
          {isFull ? (
            <p className="button-row">
              <Link className="button secondary" href={`${lessonHref(lesson.id)}/preview`}>
                {t('courses.preview')}
              </Link>
            </p>
          ) : (
            <section className="card stack" aria-labelledby="write-heading">
              <h2 id="write-heading">{t('courses.writeTitle')}</h2>
              <p>{t('courses.writeHint')}</p>
              <WriteLessonButton {...place} label={t('courses.write')} />
              <p className="hint">{t('courses.orByHand')}</p>
            </section>
          )}
          <LessonEditor
            key={lesson.id}
            context={{
              ...place,
              left: { pictures: left.pictures, total: picturesMonthlyAllowance },
            }}
            initial={{
              title: lesson.title,
              objective: lesson.objective,
              minutes: lesson.minutes,
              standards: lesson.standards,
              parts: lesson.parts,
              items: lesson.items,
              checks: lesson.checks,
            }}
            ready={lesson.ready}
            materials={materials.map(({ kind, id, title, className }) => ({
              kind,
              id,
              title,
              className,
            }))}
            standards={courseStandardsOptions({ course, standards: lesson.standards, book })}
          />
          <section className="card stack" aria-labelledby="sources-heading">
            <h2 id="sources-heading">{t('courses.sources')}</h2>
            <p className="hint">{t('courses.sourcesHint')}</p>
            {all.length === 0 ? (
              <p>{t('courses.sourcesNone')}</p>
            ) : (
              <ul className="course-items" aria-label={t('courses.sources')}>
                {all.map((source) => (
                  <li key={`${source.from}-${source.title}-${source.url ?? ''}`}>
                    <span className="course-item-title">
                      {source.url === null ? (
                        source.title
                      ) : (
                        <a href={source.url} target="_blank" rel="noopener noreferrer">
                          {source.title}
                        </a>
                      )}
                      {source.site === null ? null : <span className="hint"> ({source.site})</span>}
                    </span>
                    <form action={removeSourceAction}>
                      <Hidden
                        values={{
                          ...place,
                          from: source.from,
                          title: source.title,
                          url: source.url ?? '',
                        }}
                      />
                      <button
                        type="submit"
                        className="icon-button"
                        aria-label={t('courses.removeSource', { title: source.title })}
                      >
                        ×
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            {sources.unconfirmed.length === 0 ? null : (
              <div className="notice">
                <p>
                  <strong>{t('courses.unconfirmed')}</strong>
                </p>
                <ul>
                  {sources.unconfirmed.map((statement) => (
                    <li key={statement}>{statement}</li>
                  ))}
                </ul>
              </div>
            )}
            {searching === 'working' ? (
              <SeoRefreshProgress
                locale={locale}
                refreshing
                message={t('courses.finding')}
                intervalMs={3000}
              />
            ) : (
              <>
                {searching === 'failed' ? (
                  <p className="notice">{t('courses.findFailed')}</p>
                ) : null}
                <FindSourcesForm {...place} again={sources.found.length > 0} />
                <p className="hint">
                  {t('courses.findHint', { left: left.sources, total: sourcesMonthlyAllowance })}
                </p>
              </>
            )}
            <details className="more-options">
              <summary>
                <span className="more-title">{t('courses.addSource')}</span>
              </summary>
              <div className="more-body">
                <AddSourceForm {...place} />
              </div>
            </details>
          </section>
          {isFull ? (
            <Fold title={t('courses.rewrite')}>
              <p>{t('courses.rewriteHint')}</p>
              <WriteLessonButton
                {...place}
                label={t('courses.rewriteYes')}
                className="button secondary"
              />
            </Fold>
          ) : null}
        </>
      )}
      <nav className="course-around" aria-label={t('courses.outline')}>
        {previous === null ? (
          <span />
        ) : (
          <Link href={lessonHref(previous.id)}>
            ← {t('courses.previous', { title: previous.title })}
          </Link>
        )}
        {next === null ? null : (
          <Link href={lessonHref(next.id)}>{t('courses.next', { title: next.title })} →</Link>
        )}
      </nav>
    </section>
  );
}
