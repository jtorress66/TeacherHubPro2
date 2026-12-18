'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Reloads the page's data every few seconds while the tab is in view, so new activity (such as a
 * student's question) shows without reloading. A hidden tab asks for nothing, and returning to it
 * refreshes at once.
 */
export function LiveRefresher({ intervalMs = 5000 }: { readonly intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') router.refresh();
    };
    const timer = setInterval(refresh, intervalMs);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [router, intervalMs]);
  return null;
}
