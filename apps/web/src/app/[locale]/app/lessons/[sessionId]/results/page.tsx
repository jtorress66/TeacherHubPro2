import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  lettered,
  type LessonSessionId,
  type ResponseAnswer,
  type SlideActivity,
} from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { DrawingPicture } from '../../../../../../components/lessons/drawing-picture.tsx';
import { LessonResults } from '../../../../../../components/lessons/lesson-results.tsx';
import { MisconceptionsForm } from '../../../../../../components/lessons/misconceptions-form.tsx';
import { TableScroll } from '../../../../../../components/table-scroll.tsx';
import { getAppContainer } from '../../../../../../container.ts';
import { requireUser } from '../../../../../_lib/auth.ts';
import { deleteLessonAction } from '../../../../../_lib/lesson-actions.ts';
import { localeFrom, type LocaleParams } from '../../../../locale-param.ts';

type Props = LocaleParams & { readonly params: Promise<{ locale: string; sessionId: string }> };

export const metadata: Metadata = { title: 'TeacherHubPro' };

/** One student's answer as words (a drawing is shown as itself). */
function AnswerCell(props: {
  readonly locale: Locale;
  readonly activity: SlideActivity;
  readonly answer: ResponseAnswer;
  readonly name: string;
}) {
  const t = createTranslator(props.locale);
  const { answer, activity } = props;
  switch (answer.kind) {
    case 'choice': {
      const options = 'options' in activity ? lettered(activity.options) : [];
      const right = activity.kind === 'quick_check' ? activity.answer === answer.choice : null;
      return (
        <>
          {options[answer.choice] ?? ''}
          {right === null ? null : ` ${right ? '✓' : '✗'}`}
        </>
      );
    }
    case 'rating':
      return <>{t(`lessons.rating_${String(answer.rating)}` as Parameters<typeof t>[0])}</>;
    case 'text':
      return <>{answer.text}</>;
    case 'drawing':
      return (
        <DrawingPicture
          strokes={answer.strokes}
          label={t('lessons.drawingBy', { name: props.name })}
        />
      );
  }
}

/** The teacher's own page of a lesson's answers, with names. What the class understood; no grade. */
export default async function LessonResultsPage(props: Props) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const { sessionId } = await props.params;
  const { user } = await requireUser(locale);
  const found = await getAppContainer().getLessonResults.execute({
    actor: user,
    sessionId: sessionId as LessonSessionId,
  });
  if (!found.ok) notFound();
  const { session, participants, slides } = found.value;
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const hasAnswers = slides.some((entry) => entry.answers.some((a) => !a.hidden));
  const back =
    session.presentationId === null
      ? `/${locale}/app/presentations`
      : `/${locale}/app/presentations/${session.presentationId}#live-lessons`;

  return (
    <section className="stack">
      <p>
        <Link href={back}>← {t('presentations.back')}</Link>
      </p>
      <h1>{t('lessons.resultsTitle', { title: session.title })}</h1>
      <p className="muted">
        {day.format(session.createdAt)} · {t(`lessons.status_${session.status}`)} ·{' '}
        {t('lessons.joined', { count: participants.length })}
      </p>
      <p className="notice">{t('lessons.privateNote')}</p>
      {hasAnswers ? (
        <section className="card stack" aria-labelledby="summary-heading">
          <h2 id="summary-heading">{t('lessons.summaryTitle')}</h2>
          <p>{t('lessons.summaryIntro')}</p>
          {session.status === 'ended' ? (
            <MisconceptionsForm
              locale={locale}
              sessionId={session.id}
              label={t('lessons.summaryButton')}
            />
          ) : (
            <p className="muted">{t('lessons.summaryNeedsEnd')}</p>
          )}
        </section>
      ) : null}
      {slides.length === 0 ? <p>{t('lessons.noActivities')}</p> : null}
      {slides.map((entry) => (
        <section key={entry.index} className="card stack">
          <p className="slide-activity-kind">
            {t('lessons.slideKind', {
              n: entry.index + 1,
              kind: t(`presentations.activity_${entry.activity.kind}`),
            })}
          </p>
          <h2 lang={session.language ?? undefined}>{entry.activity.prompt}</h2>
          {entry.results.kind === 'texts' || entry.results.kind === 'drawings' ? (
            <p className="muted">{t('lessons.answerCount', { count: entry.results.total })}</p>
          ) : (
            <LessonResults locale={locale} activity={entry.activity} results={entry.results} />
          )}
          {entry.answers.length === 0 ? null : (
            <TableScroll>
              <table className="table" aria-label={t('lessons.answersBy')}>
                <thead>
                  <tr>
                    <th scope="col">{t('live.student')}</th>
                    <th scope="col">{t('lessons.answer')}</th>
                  </tr>
                </thead>
                <tbody>
                  {entry.answers.map((answer) => (
                    <tr key={answer.participantId}>
                      <td>{answer.name}</td>
                      <td>
                        <AnswerCell
                          locale={locale}
                          activity={entry.activity}
                          answer={answer.answer}
                          name={answer.name}
                        />
                        {answer.hidden ? (
                          <span className="chip">{t('lessons.hiddenTag')}</span>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          )}
        </section>
      ))}
      <form action={deleteLessonAction}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="sessionId" value={session.id} />
        <input type="hidden" name="presentationId" value={session.presentationId ?? ''} />
        <button type="submit" className="button secondary">
          {t('lessons.delete')}
        </button>
      </form>
    </section>
  );
}
