'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createTranslator, type Locale } from '@thp/i18n';
import { refreshSeoAction, type SeoRefreshState } from '../app/_lib/seo-actions.ts';
import { Submit } from './forms.tsx';

const initial: SeoRefreshState = {};

/** "Refresh now": the worker collects every search engine's numbers again. */
export function SeoRefreshForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(refreshSeoAction, initial);
  return (
    <form action={action} className="stack" aria-label={t('seo.refresh')}>
      <input type="hidden" name="locale" value={locale} />
      <div className="button-row">
        <Submit label={t('seo.refresh')} />
      </div>
      {state.outcome === 'started' ? (
        <p role="status" className="notice">
          {t('seo.refreshStarted')}
        </p>
      ) : null}
    </form>
  );
}

/** While the numbers are being collected, says so and reloads the page's data every few seconds. */
export function SeoRefreshProgress(props: {
  readonly locale: Locale;
  readonly refreshing: boolean;
  readonly intervalMs?: number;
}) {
  const t = createTranslator(props.locale);
  const router = useRouter();
  const intervalMs = props.intervalMs ?? 5_000;

  useEffect(() => {
    if (!props.refreshing) return;
    const timer = setInterval(() => {
      router.refresh();
    }, intervalMs);
    return () => {
      clearInterval(timer);
    };
  }, [props.refreshing, intervalMs, router]);

  if (!props.refreshing) return null;
  return (
    <p role="status" className="notice">
      {t('seo.refreshRunning')}
    </p>
  );
}
