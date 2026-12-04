'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createTranslator, type Locale } from '@thp/i18n';

/**
 * While the assistant is about to start or is writing drafts, says so and reloads the page's
 * data every few seconds, so new drafts show up under "Waiting for review" without a refresh.
 */
export function BlogDraftsProgress(props: {
  readonly locale: Locale;
  readonly fillPending: boolean;
  readonly writing: number;
  readonly intervalMs?: number;
}) {
  const t = createTranslator(props.locale);
  const router = useRouter();
  const busy = props.fillPending || props.writing > 0;
  const intervalMs = props.intervalMs ?? 10_000;

  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => {
      router.refresh();
    }, intervalMs);
    return () => {
      clearInterval(timer);
    };
  }, [busy, intervalMs, router]);

  if (!busy) return null;
  return (
    <p role="status" className="notice">
      {props.writing > 0
        ? t('blog.plan.writing', { count: props.writing })
        : t('blog.plan.starting')}
    </p>
  );
}
