'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ClassLive } from '@thp/application';
import { createTranslator, type Locale } from '@thp/i18n';

const checkEveryMs = 10_000;

/**
 * On a student's own pages: their class has a live game or lesson, and one tap joins it. Looks
 * again while the page is open, since the teacher often starts after students arrive.
 */
export function ClassLiveBanner(props: {
  readonly locale: Locale;
  readonly token: string;
  readonly live: ClassLive | null;
}) {
  const t = createTranslator(props.locale);
  const { token } = props;
  const [live, setLive] = useState(props.live);

  useEffect(() => {
    const check = async () => {
      if (document.hidden) return;
      const response = await fetch(`/api/s/${encodeURIComponent(token)}/live`).catch(() => null);
      if (response?.ok !== true) return;
      const reply = (await response.json().catch(() => null)) as { live: ClassLive | null } | null;
      if (reply !== null) setLive(reply.live);
    };
    const look = () => void check();
    const timer = setInterval(look, checkEveryMs);
    document.addEventListener('visibilitychange', look);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', look);
    };
  }, [token]);

  return (
    <div role="status">
      {live === null ? null : (
        <div className="class-live">
          <p>
            <span className="class-live-dot" aria-hidden="true" />
            <strong>{t('play.classLive')}</strong> {live.title}
          </p>
          <Link className="button accent large" href={`/${props.locale}/s/${token}/live`}>
            {t('play.joinNow')}
          </Link>
        </div>
      )}
    </div>
  );
}
