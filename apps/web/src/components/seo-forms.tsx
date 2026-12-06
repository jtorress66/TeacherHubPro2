'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  refreshSeoAction,
  runSiteAuditAction,
  suggestSnippetFixesAction,
  type SeoRefreshState,
} from '../app/_lib/seo-actions.ts';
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

/** "Run audit now": the worker reads the site's pages and checks their speed. */
export function SiteAuditForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(runSiteAuditAction, initial);
  return (
    <form action={action} className="stack" aria-label={t('seo.audit.run')}>
      <input type="hidden" name="locale" value={locale} />
      <div className="button-row">
        <Submit label={t('seo.audit.run')} />
      </div>
      {state.outcome === 'started' ? (
        <p role="status" className="notice">
          {t('seo.audit.started')}
        </p>
      ) : null}
    </form>
  );
}

/** "Suggest fixes now": the SEO agent drafts better search titles and descriptions. */
export function SuggestFixesForm({ locale }: { readonly locale: Locale }) {
  const t = createTranslator(locale);
  const [state, action] = useActionState(suggestSnippetFixesAction, initial);
  return (
    <form action={action} className="stack" aria-label={t('seo.suggested.suggest')}>
      <input type="hidden" name="locale" value={locale} />
      <div className="button-row">
        <Submit label={t('seo.suggested.suggest')} />
      </div>
      {state.outcome === 'started' ? (
        <p role="status" className="notice">
          {t('seo.suggested.started')}
        </p>
      ) : null}
      {state.outcome === 'over_budget' ? (
        <p role="alert" className="notice">
          {t('seo.suggested.overBudget')}
        </p>
      ) : null}
    </form>
  );
}

/**
 * While the numbers are being collected (or the audit runs), says so and reloads the page's data
 * every few seconds.
 */
export function SeoRefreshProgress(props: {
  readonly locale: Locale;
  readonly refreshing: boolean;
  /** What to say while it runs; the search numbers' message unless given. */
  readonly message?: string;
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
      {props.message ?? t('seo.refreshRunning')}
    </p>
  );
}
