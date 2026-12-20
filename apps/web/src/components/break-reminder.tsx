'use client';

import { useEffect, useState } from 'react';
import { createTranslator, type Locale } from '@thp/i18n';

/** How long a student works before a gentle reminder to take a short break. */
export const breakAfterMs = 15 * 60 * 1000;

/** Every 15 minutes on an assignment, a kind note to take a short break; answers stay on the page. */
export function BreakReminder(props: { readonly locale: Locale }) {
  const t = createTranslator(props.locale);
  const [due, setDue] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDue(true);
    }, breakAfterMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [round]);

  return (
    <div role="status" className="break-reminder-region">
      {due ? (
        <div className="notice stack break-reminder" data-testid="break-reminder">
          <p>{t('skills.breakTime')}</p>
          <p>
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                setDue(false);
                setRound((n) => n + 1);
              }}
            >
              {t('skills.breakBack')}
            </button>
          </p>
        </div>
      ) : null}
    </div>
  );
}
