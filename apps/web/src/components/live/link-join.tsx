'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ClassLiveJoin } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';
import { joinClassLiveAction } from '../../app/_lib/live-actions.ts';
import { LessonStudentScreen } from '../lessons/lesson-student-screen.tsx';
import { PlayerScreen } from './player-screen.tsx';

/** Joins what the class is doing live as the student whose link this is, then shows it. */
export function LinkJoin(props: {
  readonly locale: Locale;
  readonly realtimeUrl: string;
  readonly token: string;
}) {
  const t = createTranslator(props.locale);
  const { locale, token } = props;
  const [join, setJoin] = useState<ClassLiveJoin | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let left = false;
    void joinClassLiveAction(locale, token).then((reply) => {
      if (left) return;
      if (reply.ok) setJoin(reply.join);
      else setMessage(reply.message);
    });
    return () => {
      left = true;
    };
  }, [locale, token]);

  const back = (
    <p>
      <Link href={`/${locale}/s/${token}`}>{t('student.backHome')}</Link>
    </p>
  );
  if (join?.kind === 'game') {
    // The link's pages already have the student's reading tools around them.
    return (
      <PlayerScreen
        locale={locale}
        realtimeUrl={props.realtimeUrl}
        ticket={join.ticket}
        readingTools={false}
        before={back}
      />
    );
  }
  return (
    <main className="student-page stack">
      {back}
      {join !== null ? (
        <LessonStudentScreen locale={locale} realtimeUrl={props.realtimeUrl} ticket={join.ticket} />
      ) : (
        <p role="status" className={message === null ? undefined : 'notice'}>
          {message ?? t('live.connecting')}
        </p>
      )}
    </main>
  );
}
