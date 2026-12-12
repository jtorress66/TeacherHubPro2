'use client';

import { createTranslator, type Locale } from '@thp/i18n';
import { useRealtimeSocket } from '../live/use-live-socket.ts';
import { SlideView } from '../slide-view.tsx';
import { ActivityAnswer } from './activity-answer.tsx';
import { LessonResults } from './lesson-results.tsx';

/** A student's device in a live lesson: the slide's activity to answer, then the class's results. */
export function LessonStudentScreen(props: {
  readonly locale: Locale;
  readonly realtimeUrl: string;
  readonly ticket: string;
}) {
  const t = createTranslator(props.locale);
  const { view, state, error, send } = useRealtimeSocket(
    props.realtimeUrl,
    '/lesson',
    props.ticket,
  );
  if (error === 'removed') {
    return (
      <p role="alert" className="alert">
        {t('lessons.removed')}
      </p>
    );
  }
  if (view === null) {
    return <p role="status">{t(state === 'closed' ? 'live.reconnecting' : 'live.connecting')}</p>;
  }
  const activity = view.slide.activity;

  return (
    <div className="stack live-player lesson-player">
      {state === 'closed' ? <p className="alert">{t('live.reconnecting')}</p> : null}
      {error !== null && error !== 'unauthenticated' ? (
        <p className="alert" role="alert">
          {t(error === 'not_allowed' ? 'lessons.closedNow' : 'lessons.notSent')}
        </p>
      ) : null}
      <h1>{view.title}</h1>

      {view.status === 'lobby' ? <p role="status">{t('lessons.waiting')}</p> : null}

      {view.status === 'live' && activity === null ? (
        <>
          <p className="notice" role="status">
            {t('lessons.lookUp')}
          </p>
          <SlideView
            locale={props.locale}
            slide={view.slide}
            theme={view.theme}
            lang={view.language}
          />
        </>
      ) : null}

      {view.status === 'live' && activity !== null ? (
        <>
          <section className="lesson-turn" aria-labelledby="lesson-turn-question">
            <p className="slide-activity-kind">{t(`presentations.activity_${activity.kind}`)}</p>
            <h2
              id="lesson-turn-question"
              className="live-question"
              lang={view.language ?? undefined}
            >
              {activity.prompt}
            </h2>
            {view.locked ? (
              <p role="status" className="notice">
                {t('lessons.locked')}
              </p>
            ) : (
              <p className="lesson-how">
                <strong>{t('lessons.yourTurn')}</strong> {t(`lessons.how_${activity.kind}`)}
              </p>
            )}
            <ActivityAnswer
              key={view.current}
              locale={props.locale}
              activity={activity}
              yourAnswer={view.yourAnswer}
              locked={view.locked}
              onAnswer={(answer) => {
                send({ type: 'answer', slide: view.current, ...answer });
              }}
            />
            {view.yourAnswer !== null && !view.locked ? (
              <p role="status" className="notice">
                ✓ {t('lessons.sent')}
              </p>
            ) : null}
          </section>
          {view.results !== null ? (
            <LessonResults locale={props.locale} activity={activity} results={view.results} />
          ) : null}
        </>
      ) : null}

      {view.status === 'ended' ? (
        <p role="status" className="game-result">
          {t('lessons.ended')}
        </p>
      ) : null}
    </div>
  );
}
