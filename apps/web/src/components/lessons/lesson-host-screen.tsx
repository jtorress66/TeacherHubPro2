'use client';

import { useEffect } from 'react';
import type { LessonView } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';
import { joinAddress } from '../../server/join-address.ts';
import { JoinPanel } from '../live/join-panel.tsx';
import { useRealtimeSocket } from '../live/use-live-socket.ts';
import { slideStep } from './lesson-helpers.ts';
import { SlideView } from '../slide-view.tsx';
import { LessonResults } from './lesson-results.tsx';

type Send = (message: Readonly<Record<string, unknown>>) => void;

function Toggle(props: {
  readonly on: boolean;
  readonly onLabel: string;
  readonly offLabel: string;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={props.on ? 'button' : 'button secondary'}
      aria-pressed={props.on}
      onClick={props.onClick}
    >
      {props.on ? props.onLabel : props.offLabel}
    </button>
  );
}

/** Who joined, by first name, with a way to remove someone: only when names are turned on. */
function People(props: {
  readonly locale: Locale;
  readonly view: LessonView;
  readonly send: Send;
}) {
  const t = createTranslator(props.locale);
  if (props.view.people === null) return null;
  return (
    <ul className="live-players" aria-label={t('lessons.joined', { count: props.view.joined })}>
      {props.view.people.map((person) => (
        <li key={person.id}>
          <span>{person.name}</span>
          <button
            type="button"
            className="link-button"
            aria-label={t('live.remove', { name: person.name })}
            onClick={() => {
              props.send({ type: 'remove', participantId: person.id });
            }}
          >
            ✕
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * The teacher's screen, made to be projected: the PIN to join, the slide on screen, and the
 * controls to move, close answers, show results and names, and end.
 */
export function LessonHostScreen(props: {
  readonly locale: Locale;
  readonly realtimeUrl: string;
  readonly ticket: string;
  readonly appUrl: string;
  readonly resultsHref: string;
}) {
  const t = createTranslator(props.locale);
  const { view, state, error, send } = useRealtimeSocket(
    props.realtimeUrl,
    '/lesson',
    props.ticket,
  );
  const live = view?.status === 'live';
  const current = view?.current ?? 0;
  const slideCount = view?.slideCount ?? 0;

  useEffect(() => {
    if (!live) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target.tagName : '';
      const step = slideStep(event.key, target);
      const next = current + step;
      if (step === 0 || next < 0 || next >= slideCount) return;
      event.preventDefault();
      send({ type: 'go', slide: next });
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [live, current, slideCount, send]);

  if (view === null) {
    return <p role="status">{t(state === 'closed' ? 'live.reconnecting' : 'live.connecting')}</p>;
  }
  const activity = view.slide.activity;
  const last = view.current + 1 >= view.slideCount;
  const names = (
    <Toggle
      on={view.showNames}
      onLabel={t('lessons.hideNames')}
      offLabel={t('lessons.showNames')}
      onClick={() => {
        send({ type: 'names', shown: !view.showNames });
      }}
    />
  );
  const end = (
    <button
      type="button"
      className="button secondary"
      onClick={() => {
        send({ type: 'end' });
      }}
    >
      {t('lessons.end')}
    </button>
  );

  return (
    <div className="stack live-stage lesson-stage">
      {state === 'closed' ? <p className="alert">{t('live.reconnecting')}</p> : null}
      {error !== null ? (
        <p className="alert">{t(`errors.${error}` as Parameters<typeof t>[0])}</p>
      ) : null}

      {view.status === 'lobby' ? (
        <>
          <h1>{view.title}</h1>
          <JoinPanel
            locale={props.locale}
            appUrl={props.appUrl}
            pin={view.pin}
            testId="lesson-pin"
          />
          <p className="notice">{t('lessons.lobbyHow', { url: joinAddress(props.appUrl) })}</p>
          <p role="status">
            {view.joined === 0 ? t('live.waiting') : t('lessons.joined', { count: view.joined })}
          </p>
          <People locale={props.locale} view={view} send={send} />
          <div className="button-row">
            <button
              type="button"
              className="button accent large"
              onClick={() => {
                send({ type: 'start' });
              }}
            >
              {t('lessons.start')}
            </button>
            {names}
            {end}
          </div>
        </>
      ) : null}

      {view.status === 'live' ? (
        <>
          <div className="lesson-bar">
            <div className="lesson-bar-row">
              <button
                type="button"
                className="button secondary"
                disabled={view.current === 0}
                onClick={() => {
                  send({ type: 'go', slide: view.current - 1 });
                }}
              >
                {t('presentations.previous')}
              </button>
              <span className="lesson-position" aria-live="polite">
                {t('presentations.position', { number: view.current + 1, total: view.slideCount })}
              </span>
              <button
                type="button"
                className="button"
                disabled={last}
                onClick={() => {
                  send({ type: 'go', slide: view.current + 1 });
                }}
              >
                {t('presentations.next')}
              </button>
              <span className="chip" data-testid="lesson-pin">
                {t('lessons.pinChip', { pin: view.pin ?? '' })}
              </span>
              <span className="chip">{t('lessons.joined', { count: view.joined })}</span>
              {end}
            </div>
            <div className="lesson-bar-row">
              {activity !== null ? (
                <>
                  <span className="badge">{t('lessons.questionSlide')}</span>
                  <span className="chip" role="status">
                    {t('lessons.answered', { answered: view.answered, total: view.joined })}
                  </span>
                  <Toggle
                    on={view.locked}
                    onLabel={t('lessons.unlock')}
                    offLabel={t('lessons.lock')}
                    onClick={() => {
                      send({ type: 'lock', locked: !view.locked });
                    }}
                  />
                  <Toggle
                    on={view.showResults}
                    onLabel={t('lessons.hideResults')}
                    offLabel={t('lessons.showResults')}
                    onClick={() => {
                      send({ type: 'results', shown: !view.showResults });
                    }}
                  />
                </>
              ) : (
                <span className="muted">{t('lessons.regularSlide')}</span>
              )}
              {names}
            </div>
            <p className="muted small">{t('lessons.keysHint')}</p>
          </div>
          <SlideView
            key={view.current}
            locale={props.locale}
            slide={view.slide}
            theme={view.theme}
            lang={view.language}
            animate
          />
          {activity !== null && view.showResults && view.results !== null ? (
            <LessonResults
              locale={props.locale}
              activity={activity}
              results={view.results}
              onHide={(participantId, hidden) => {
                send({ type: 'hide', participantId, slide: view.current, hidden });
              }}
            />
          ) : null}
          <People locale={props.locale} view={view} send={send} />
        </>
      ) : null}

      {view.status === 'ended' ? (
        <>
          <h1>{view.title}</h1>
          <p role="status" className="notice">
            {t('lessons.endedHost')}
          </p>
          <p>
            <a className="button" href={props.resultsHref}>
              {t('lessons.seeResults')}
            </a>
          </p>
        </>
      ) : null}
    </div>
  );
}
