'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { LessonView, LiveView } from '@thp/application';

/** What the realtime server sends (see apps/realtime). */
type ServerMessage<V> =
  { readonly type: 'view'; readonly view: V } | { readonly type: 'error'; readonly code: string };

/** What each realtime path sends its screens. */
interface PathViews {
  readonly '/live': LiveView;
  readonly '/lesson': LessonView;
}

/** Errors after which reconnecting cannot help. */
const final = new Set(['unauthenticated', 'removed']);

export type SocketState = 'connecting' | 'open' | 'closed';

const maxRetryMs = 8000;

/**
 * Connects to a live game (`/live`) or lesson (`/lesson`) with a ticket (sent in the first
 * message, never in the URL), keeps the latest view, and reconnects with back-off until the
 * ticket is refused.
 */
export function useRealtimeSocket<P extends keyof PathViews>(
  realtimeUrl: string,
  path: P,
  ticket: string,
) {
  const [view, setView] = useState<PathViews[P] | null>(null);
  const [receivedAt, setReceivedAt] = useState(0);
  const [state, setState] = useState<SocketState>('connecting');
  const [error, setError] = useState<string | null>(null);
  const socket = useRef<WebSocket | null>(null);

  useEffect(() => {
    let stopped = false;
    let attempt = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const connect = () => {
      const ws = new WebSocket(`${realtimeUrl.replace(/^http/u, 'ws')}${path}`);
      socket.current = ws;
      ws.onopen = () => {
        attempt = 0;
        setState('open');
        ws.send(JSON.stringify({ type: 'hello', ticket }));
      };
      ws.onmessage = (event) => {
        const message = JSON.parse(String(event.data)) as ServerMessage<PathViews[P]>;
        if (message.type === 'view') {
          setView(message.view);
          setReceivedAt(Date.now());
          setError(null);
          return;
        }
        setError(message.code);
        if (final.has(message.code)) stopped = true;
      };
      ws.onclose = () => {
        setState('closed');
        if (stopped) return;
        retry = setTimeout(connect, Math.min(maxRetryMs, 500 * 2 ** attempt));
        attempt += 1;
      };
    };
    connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      socket.current?.close();
    };
  }, [realtimeUrl, path, ticket]);

  const send = useCallback((message: Readonly<Record<string, unknown>>) => {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(message));
  }, []);

  return { view, receivedAt, state, error, send };
}

export const useLiveSocket = (realtimeUrl: string, ticket: string) =>
  useRealtimeSocket(realtimeUrl, '/live', ticket);

/** Whole seconds left on the question, counting down between views. */
export function useCountdown(view: LiveView | null, receivedAt: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (view?.status !== 'question') return;
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 250);
    return () => {
      clearInterval(timer);
    };
  }, [view]);
  if (view?.status !== 'question') return 0;
  return Math.max(0, Math.ceil((view.timeLeftMs - (now - receivedAt)) / 1000));
}
