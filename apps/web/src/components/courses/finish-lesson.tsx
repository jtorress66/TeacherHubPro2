'use client';

import { useState, useTransition } from 'react';
import type { FinishedLesson, StudentCourseCheck } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';
import { finishCourseLessonAction } from '../../app/_lib/course-actions.ts';
import { CoursePictureView } from './lesson-reading.tsx';

/**
 * The end of a lesson: its practice questions, or one button when it has none. Finishing opens
 * the next lesson. In the teacher's preview nothing is sent or saved.
 */
export function FinishLesson(props: {
  readonly locale: Locale;
  readonly checks: readonly StudentCourseCheck[];
  readonly pictures: string;
  /** The student's link and lesson; null in the teacher's preview. */
  readonly student: {
    readonly token: string;
    readonly courseId: string;
    readonly lessonId: string;
  } | null;
  readonly courseHref: string;
}) {
  const { locale, checks, student, courseHref } = props;
  const t = createTranslator(locale);
  const empty = checks.map(() => null);
  const [answers, setAnswers] = useState<readonly (number | null)[]>(empty);
  const [result, setResult] = useState<FinishedLesson | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const finish = () => {
    if (student === null) return;
    if (answers.includes(null)) {
      setProblem(t('courses.student.chooseAll'));
      return;
    }
    startTransition(async () => {
      const reply = await finishCourseLessonAction(student.token, {
        courseId: student.courseId,
        lessonId: student.lessonId,
        answers: [...answers],
      });
      setProblem(reply.ok ? null : t('courses.student.closed'));
      if (reply.ok) setResult(reply.result);
    });
  };

  if (result !== null) {
    return (
      <div className="card stack lesson-done" role="status">
        <h2>{t(result.courseDone ? 'courses.student.finished' : 'courses.student.wellDone')}</h2>
        {result.total === 0 ? null : (
          <p>{t('courses.student.score', { score: result.score, total: result.total })}</p>
        )}
        {result.corrections.length === 0 ? null : (
          <ul className="list" aria-label={t('courses.student.checkTitle')}>
            {result.corrections.map((c) => (
              <li key={c.check}>
                {t('courses.student.correction', { n: c.check + 1, right: c.right })}
              </li>
            ))}
          </ul>
        )}
        <div className="button-row">
          {result.next === null ? (
            <a className="button accent large" href={courseHref}>
              {t('courses.student.backToCourse')}
            </a>
          ) : (
            <a className="button accent large" href={`${courseHref}/${result.next.id}`}>
              {t('courses.student.nextLesson', { title: result.next.title })}
            </a>
          )}
          {checks.length === 0 ? null : (
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setAnswers(empty);
                setResult(null);
              }}
            >
              {t('courses.student.tryAgain')}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form
      className="stack"
      aria-label={t(checks.length === 0 ? 'courses.student.finish' : 'courses.student.checkTitle')}
      onSubmit={(event) => {
        event.preventDefault();
        finish();
      }}
    >
      {checks.length === 0 ? null : <h2>{t('courses.student.checkTitle')}</h2>}
      {checks.map((check, c) => (
        <fieldset key={c} className="stack course-question">
          <legend className="lesson-question">
            {c + 1}. {check.prompt}
          </legend>
          {check.picture === null ? null : (
            <CoursePictureView locale={locale} picture={check.picture} pictures={props.pictures} />
          )}
          <div className="answer-grid">
            {check.options.map((option, o) => (
              <button
                key={o}
                type="button"
                className={`answer answer-${String(o % 6)}${answers[c] === o ? ' right' : ''}`}
                aria-pressed={answers[c] === o}
                onClick={() => {
                  setProblem(null);
                  setAnswers(answers.map((a, i) => (i === c ? o : a)));
                }}
              >
                <span className="answer-text">{option}</span>
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      {problem === null ? null : (
        <p role="alert" className="alert">
          {problem}
        </p>
      )}
      <div className="button-row">
        <button
          type="submit"
          className="button accent large"
          disabled={pending || student === null}
        >
          {t(checks.length === 0 ? 'courses.student.finish' : 'courses.student.checkAnswers')}
        </button>
      </div>
    </form>
  );
}
