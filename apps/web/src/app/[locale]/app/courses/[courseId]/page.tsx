import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CourseId, CourseLesson, CourseUnit, StandardInfo } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  CourseDetailsForm,
  OutlineTitleForm,
  ShareCourseForm,
  WriteLessonButton,
} from '../../../../../components/courses/course-forms.tsx';
import { Fold } from '../../../../../components/fold.tsx';
import { Hidden } from '../../../../../components/form-fields.tsx';
import { CreateClassStep } from '../../../../../components/next-step.tsx';
import { SeoRefreshProgress } from '../../../../../components/seo-forms.tsx';
import { TrialAiNotice } from '../../../../../components/trial-ai-notice.tsx';
import { getAppContainer } from '../../../../../container.ts';
import { lessonState, subjectAndGrade } from '../../../../../server/course-view.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import {
  copyCourseAction,
  deleteCourseAction,
  moveInOutlineAction,
} from '../../../../_lib/course-actions.ts';
import { localeFrom, type LocaleParams } from '../../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; courseId: string }> };

export const metadata: Metadata = { title: 'TeacherHubPro' };

interface Place {
  readonly locale: Locale;
  readonly courseId: string;
}

/** Moves or deletes a unit or a lesson: everything that is not opening it, one tap away. */
function ChangeMenu(
  props: Place & {
    readonly title: string;
    readonly about: { readonly unitId: string } | { readonly lessonId: string };
    readonly deleteText: string;
    readonly isFirst: boolean;
    readonly isLast: boolean;
    readonly children?: React.ReactNode;
  },
) {
  const { locale, courseId, title, about } = props;
  const t = createTranslator(locale);
  const kind = 'unitId' in about ? 'unit' : 'lesson';
  const hidden = { locale, courseId, ...about };
  const move = (to: 'up' | 'down', off: boolean) => (
    <form action={moveInOutlineAction}>
      <Hidden values={{ ...hidden, change: `move_${kind}`, to }} />
      <button
        type="submit"
        className="icon-button"
        disabled={off}
        aria-label={t(to === 'up' ? 'courses.moveUp' : 'courses.moveDown', { title })}
      >
        {to === 'up' ? '↑' : '↓'}
      </button>
    </form>
  );
  return (
    <details className="course-change">
      <summary aria-label={t('courses.more', { title })}>⋯</summary>
      <div className="stack">
        <div className="button-row">
          {move('up', props.isFirst)}
          {move('down', props.isLast)}
        </div>
        {props.children}
        <details>
          <summary>{t('courses.remove', { title })}</summary>
          <form action={moveInOutlineAction} className="stack">
            <Hidden values={{ ...hidden, change: `delete_${kind}` }} />
            <p>{props.deleteText}</p>
            <div>
              <button type="submit" className="button danger">
                {t('courses.removeYes')}
              </button>
            </div>
          </form>
        </details>
      </div>
    </details>
  );
}

function LessonRow(
  props: Place & {
    readonly lesson: CourseLesson;
    readonly now: Date;
    readonly isFirst: boolean;
    readonly isLast: boolean;
  },
) {
  const { locale, courseId, lesson } = props;
  const t = createTranslator(locale);
  const state = lessonState(lesson, props.now);
  const { title } = lesson;
  return (
    <li className="course-lesson" data-testid="course-lesson">
      <div className="course-lesson-about">
        <Link href={`/${locale}/app/courses/${courseId}/lessons/${lesson.id}`}>{title}</Link>
        {lesson.objective === null ? null : <p className="muted small">{lesson.objective}</p>}
        {lesson.standards.length === 0 ? null : (
          <p className="chip-row">
            {lesson.standards.map((code) => (
              <span key={code} className="standard-chip">
                {code}
              </span>
            ))}
          </p>
        )}
      </div>
      <span className={`chip course-state course-state-${state}`}>
        {t(`courses.state_${state}`)}
      </span>
      {state === 'empty' || state === 'failed' ? (
        <WriteLessonButton
          locale={locale}
          courseId={courseId}
          lessonId={lesson.id}
          label={t('courses.write')}
          name={t('courses.writeFor', { title })}
          className="button small"
        />
      ) : (
        <Link
          className="button secondary small"
          href={`/${locale}/app/courses/${courseId}/lessons/${lesson.id}`}
          aria-label={t('courses.openLessonFor', { title })}
        >
          {t('courses.openLesson')}
        </Link>
      )}
      <ChangeMenu
        locale={locale}
        courseId={courseId}
        title={title}
        about={{ lessonId: lesson.id }}
        deleteText={t('courses.removeLessonAsk')}
        isFirst={props.isFirst}
        isLast={props.isLast}
      />
    </li>
  );
}

function Unit(
  props: Place & {
    readonly unit: CourseUnit;
    readonly at: number;
    readonly units: number;
    readonly now: Date;
  },
) {
  const { locale, courseId, unit, at, units } = props;
  const t = createTranslator(locale);
  const isFirst = at === 0;
  const isLast = at === units - 1;
  return (
    <section className="card stack course-unit" aria-labelledby={`unit-${unit.id}`}>
      <header>
        <h3 id={`unit-${unit.id}`}>{unit.title}</h3>
        <ChangeMenu
          locale={locale}
          courseId={courseId}
          title={unit.title}
          about={{ unitId: unit.id }}
          deleteText={t('courses.removeUnitAsk', { count: unit.lessons.length })}
          isFirst={isFirst}
          isLast={isLast}
        >
          <OutlineTitleForm
            locale={locale}
            courseId={courseId}
            id={`rename-${unit.id}`}
            change="rename_unit"
            unitId={unit.id}
            label={t('courses.unitTitle')}
            button={t('courses.renameUnit')}
            title={unit.title}
          />
        </ChangeMenu>
      </header>
      {unit.lessons.length === 0 ? (
        <p className="muted">{t('courses.emptyUnit')}</p>
      ) : (
        <ol className="course-lessons" aria-label={unit.title}>
          {unit.lessons.map((lesson, i) => (
            <LessonRow
              key={lesson.id}
              locale={locale}
              courseId={courseId}
              lesson={lesson}
              now={props.now}
              isFirst={isFirst && i === 0}
              isLast={isLast && i === unit.lessons.length - 1}
            />
          ))}
        </ol>
      )}
      <OutlineTitleForm
        locale={locale}
        courseId={courseId}
        id={`add-${unit.id}`}
        change="add_lesson"
        unitId={unit.id}
        label={t('courses.newLesson', { unit: unit.title })}
        button={t('courses.addLesson')}
      />
    </section>
  );
}

const Standards = (props: { readonly title: string; readonly rows: readonly StandardInfo[] }) =>
  props.rows.length === 0 ? null : (
    <>
      <h3>{props.title}</h3>
      <ul className="code-notes">
        {props.rows.map(({ code, description }) => (
          <li key={code}>
            <span className="standard-chip">{code}</span> {description}
          </li>
        ))}
      </ul>
    </>
  );

/** A course as its teacher builds it: outline, what is left to do, standards and sharing. */
export default async function CoursePage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { courseId } = await props.params;
  const { user } = await requireUser(locale);
  const found = await getAppContainer().getCourse.execute({
    actor: user,
    courseId: courseId as CourseId,
  });
  if (!found.ok) notFound();
  const { course, coverage, checks, classes } = found.value;
  const now = new Date();
  const lessons = course.units.flatMap((unit) => unit.lessons);
  const states = lessons.map((lesson) => lessonState(lesson, now));
  const allReady = lessons.length > 0 && states.every((state) => state === 'ready');
  const isShared = course.classIds.length > 0;
  const base = `/${locale}/app/courses`;
  const steps = [
    { text: t('courses.step1'), done: lessons.length > 0 },
    { text: t('courses.step2'), done: allReady },
    { text: t('courses.step3'), done: isShared },
  ];
  const left = [
    ...(checks.empty === 0 ? [] : [t('courses.checkEmpty', { count: checks.empty })]),
    ...(checks.toCheck === 0 ? [] : [t('courses.checkToCheck', { count: checks.toCheck })]),
    ...(checks.noStandards === 0
      ? []
      : [t('courses.checkNoStandards', { count: checks.noStandards })]),
    ...(checks.noSources === 0 ? [] : [t('courses.checkNoSources', { count: checks.noSources })]),
    ...checks.partlyHidden.map((title) => t('courses.checkHidden', { title })),
  ];
  const hidden = { locale, courseId: course.id };

  return (
    <section className="stack">
      <p>
        <Link href={base}>← {t('courses.back')}</Link>
      </p>
      <header className="page-hero card school-hero">
        <div>
          <h1>{course.title}</h1>
          <p className="map-follows">{subjectAndGrade(locale, course)}</p>
          {course.description === null ? null : <p>{course.description}</p>}
        </div>
        <ol className="map-steps course-steps" aria-label={t('courses.stepsTitle')}>
          {steps.map(({ text, done }) => (
            <li key={text} className={done ? 'is-done' : undefined}>
              {text}
              {done ? <span className="chip chip-done">✓ {t('courses.stepDone')}</span> : null}
            </li>
          ))}
        </ol>
        {isShared ? (
          <p>
            <Link className="button" href={`${base}/${course.id}/progress`}>
              {t('courses.progress')}
            </Link>
          </p>
        ) : null}
      </header>
      <TrialAiNotice locale={locale} />
      <SeoRefreshProgress
        locale={locale}
        refreshing={states.includes('writing')}
        message={t('courses.writing')}
      />
      <Fold title={t('courses.details')}>
        <CourseDetailsForm
          locale={locale}
          courseId={course.id}
          title={course.title}
          description={course.description}
          inOrder={course.inOrder}
        />
      </Fold>

      <h2>{t('courses.outline')}</h2>
      {course.units.map((unit, at) => (
        <Unit
          key={unit.id}
          locale={locale}
          courseId={course.id}
          unit={unit}
          at={at}
          units={course.units.length}
          now={now}
        />
      ))}
      <OutlineTitleForm
        locale={locale}
        courseId={course.id}
        id="add-unit"
        change="add_unit"
        label={t('courses.newUnit')}
        button={t('courses.addUnit')}
      />

      <Fold
        title={
          coverage.listed
            ? t('courses.standards', {
                covered: coverage.covered.length,
                missing: coverage.missing.length,
              })
            : t('courses.standardsNone')
        }
      >
        {coverage.listed ? null : <p>{t('courses.unlisted')}</p>}
        <Standards title={t('courses.covered')} rows={coverage.covered} />
        <Standards title={t('courses.missing')} rows={coverage.missing} />
      </Fold>

      <section className="card stack" id="share" aria-labelledby="share-heading">
        <h2 id="share-heading">{t('courses.share')}</h2>
        <p>{t('courses.shareHint')}</p>
        {lessons.length === 0 ? null : (
          <div className="course-checks">
            <h3>{t('courses.checksTitle')}</h3>
            {left.length === 0 ? (
              <p>✓ {t('courses.checkGood')}</p>
            ) : (
              <ul>
                {left.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            )}
            <p className="hint">{t('courses.checksNote')}</p>
          </div>
        )}
        {classes.length === 0 ? (
          <CreateClassStep locale={locale} text={t('courses.shareNoClass')} />
        ) : !isShared && !states.includes('ready') ? (
          <p className="notice">{t('courses.shareNeedsReady')}</p>
        ) : (
          <ShareCourseForm
            locale={locale}
            courseId={course.id}
            classes={classes.map(({ id, name }) => ({ id, name }))}
            classIds={course.classIds}
          />
        )}
        {isShared ? (
          <ul className="list">
            {classes
              .filter(({ id }) => course.classIds.includes(id))
              .map(({ id, name }) => (
                <li key={id}>
                  <Link href={`/${locale}/app/classes/${id}/student-links`}>
                    {t('courses.studentLinks', { name })}
                  </Link>
                </li>
              ))}
          </ul>
        ) : null}
      </section>

      <Fold title={t('courses.copy')}>
        <form action={copyCourseAction} className="stack">
          <Hidden values={hidden} />
          <p>{t('courses.copyHint')}</p>
          <div className="field">
            <label htmlFor="copy-title">{t('courses.copyName')}</label>
            <input
              id="copy-title"
              name="title"
              defaultValue={t('courses.copyTitle', { title: course.title })}
              required
            />
          </div>
          <div>
            <button type="submit" className="button secondary">
              {t('courses.copy')}
            </button>
          </div>
        </form>
      </Fold>
      <Fold title={t('courses.delete')}>
        <form action={deleteCourseAction} className="stack">
          <Hidden values={hidden} />
          <p>{t('courses.deleteHint')}</p>
          <div>
            <button type="submit" className="button danger">
              {t('courses.deleteYes')}
            </button>
          </div>
        </form>
      </Fold>
    </section>
  );
}
