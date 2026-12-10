import { useSyncExternalStore } from 'react';

/**
 * Whether the home page may move: not when the device asks for reduced motion, and not after
 * the visitor presses "Pause animations" (WCAG 2.2.2). The choice is kept in this browser.
 */
const storageKey = 'thp-motion';
const reducedQuery = '(prefers-reduced-motion: reduce)';

export function motionPaused(): boolean {
  return document.documentElement.dataset.motion === 'paused';
}

export function motionAllowed(): boolean {
  return !motionPaused() && !window.matchMedia(reducedQuery).matches;
}

export function setMotionPaused(paused: boolean): void {
  if (paused) document.documentElement.dataset.motion = 'paused';
  else delete document.documentElement.dataset.motion;
  try {
    if (paused) window.localStorage.setItem(storageKey, 'paused');
    else window.localStorage.removeItem(storageKey);
  } catch {
    // Storage can be blocked; the pause still holds until the page is left.
  }
}

/** Applies a pause saved on an earlier visit. */
export function restoreMotionChoice(): void {
  try {
    if (window.localStorage.getItem(storageKey) === 'paused') {
      document.documentElement.dataset.motion = 'paused';
    }
  } catch {
    // Storage can be blocked: nothing was saved.
  }
}

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['data-motion'] });
  const query = window.matchMedia(reducedQuery);
  query.addEventListener('change', onChange);
  return () => {
    observer.disconnect();
    query.removeEventListener('change', onChange);
  };
}

/** Re-renders when motion is paused or played, or the device's motion setting changes. */
export function useMotionAllowed(): boolean {
  return useSyncExternalStore(subscribe, motionAllowed, () => false);
}

export function useMotionPaused(): boolean {
  return useSyncExternalStore(subscribe, motionPaused, () => false);
}
