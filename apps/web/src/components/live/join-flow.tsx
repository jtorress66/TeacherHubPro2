'use client';

import { useEffect, useState } from 'react';
import type { LessonLobby, LiveLobby } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';
import { findByPinAction, joinLessonAction } from '../../app/_lib/lesson-actions.ts';
import { joinLiveAction } from '../../app/_lib/live-actions.ts';
import { LessonStudentScreen } from '../lessons/lesson-student-screen.tsx';
import { PlayerScreen } from './player-screen.tsx';

/** A PIN finds a live game or a live lesson. */
type Found =
  | { readonly kind: 'game'; readonly lobby: LiveLobby }
  | { readonly kind: 'lesson'; readonly lobby: LessonLobby };

const tokenKey = (pin: string, studentId: string) => `thp-live-${pin}-${studentId}`;

/** Remembers this device's reconnect token for the session; storage may be unavailable. */
function remembered(pin: string, studentId: string): string | undefined {
  try {
    return sessionStorage.getItem(tokenKey(pin, studentId)) ?? undefined;
  } catch {
    return undefined;
  }
}

function remember(pin: string, studentId: string, token: string): void {
  try {
    sessionStorage.setItem(tokenKey(pin, studentId), token);
  } catch {
    // Without storage the student can still play; they just can't rejoin after a reload.
  }
}

/**
 * How a student joins a live game or lesson without an account: the PIN on the board, then
 * their own name.
 */
export function JoinFlow(props: {
  readonly locale: Locale;
  readonly realtimeUrl: string;
  readonly initialPin: string;
}) {
  const t = createTranslator(props.locale);
  const [pin, setPin] = useState(props.initialPin);
  const [found, setFound] = useState<Found | null>(null);
  const [ticket, setTicket] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // A scanned QR code brings the PIN, so the names show at once.
  const scanned = props.initialPin;
  useEffect(() => {
    if (scanned.length !== 6) return;
    void findByPinAction({ pin: scanned }).then((reply) => {
      if (reply.ok) setFound(reply);
    });
  }, [scanned]);

  const lobby = found?.lobby ?? null;
  if (ticket !== null && found !== null) {
    const screen = { locale: props.locale, realtimeUrl: props.realtimeUrl, ticket };
    return found.kind === 'lesson' ? (
      <main className="student-page">
        <LessonStudentScreen {...screen} />
      </main>
    ) : (
      <PlayerScreen {...screen} />
    );
  }

  const find = async () => {
    setBusy(true);
    const reply = await findByPinAction({ pin });
    setBusy(false);
    setFound(reply.ok ? reply : null);
    setMessage(reply.ok ? null : t(reply.closed === true ? 'errors.plan_ended' : 'play.notFound'));
  };

  const join = async (studentId: string) => {
    setBusy(true);
    const reconnectToken = remembered(pin, studentId);
    const input = {
      pin,
      studentId,
      ...(reconnectToken === undefined ? {} : { reconnectToken }),
    };
    const reply =
      found?.kind === 'lesson'
        ? await joinLessonAction(props.locale, input)
        : await joinLiveAction(props.locale, input);
    setBusy(false);
    if (!reply.ok) {
      setMessage(reply.message);
      void find();
      return;
    }
    remember(pin, studentId, reply.join.reconnectToken);
    setTicket(reply.join.ticket);
  };

  return (
    <main className="student-page stack live-join-flow">
      <h1>{lobby?.title ?? t('play.title')}</h1>
      {message !== null ? (
        <p role="alert" className="alert">
          {message}
        </p>
      ) : null}
      {lobby === null ? (
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            void find();
          }}
        >
          <div className="field">
            <label htmlFor="live-pin-input">{t('play.pin')}</label>
            <input
              id="live-pin-input"
              className="pin-input"
              inputMode="numeric"
              autoComplete="off"
              maxLength={6}
              value={pin}
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/gu, ''));
              }}
            />
          </div>
          <button type="submit" className="button accent large" disabled={busy || pin.length !== 6}>
            {t('play.join')}
          </button>
        </form>
      ) : (
        <>
          <h2>{t('play.pickName')}</h2>
          <ul className="name-grid" aria-label={t('play.pickName')}>
            {lobby.names.map((entry) => (
              <li key={entry.studentId}>
                <button
                  type="button"
                  className="button secondary large"
                  disabled={busy || entry.taken}
                  onClick={() => {
                    void join(entry.studentId);
                  }}
                >
                  {entry.name}
                  {entry.taken ? <span className="small">{t('play.taken')}</span> : null}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
