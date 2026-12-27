// The demo video player's small rules: time display, speeds, jumps and keyboard keys.

const known = (value: number): boolean => Number.isFinite(value) && value > 0;

/** "1:59", or "1:02:03" past an hour; 0:00 while the length is unknown. */
export function clock(seconds: number): string {
  const total = known(seconds) ? Math.floor(seconds) : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, '0');
  return hours > 0
    ? `${String(hours)}:${String(minutes).padStart(2, '0')}:${rest}`
    : `${String(minutes)}:${rest}`;
}

/** The speeds the speed button steps through, starting from normal. */
export const speeds = [1, 1.25, 1.5, 0.75] as const;

export function nextSpeed(current: number): number {
  const at = speeds.findIndex((speed) => speed === current);
  return at === -1 ? 1 : (speeds[(at + 1) % speeds.length] ?? 1);
}

/** Where a jump of `delta` seconds lands, never before the start or past the end. */
export function seekTo(current: number, delta: number, duration: number): number {
  const target = Math.max(0, current + delta);
  return known(duration) ? Math.min(duration, target) : target;
}

export function playedPercent(current: number, duration: number): number {
  return known(duration) ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;
}

export type KeyAction = 'toggle' | 'back' | 'forward' | 'mute' | 'captions' | 'fullscreen';

const keys: Readonly<Record<string, KeyAction>> = {
  ' ': 'toggle',
  k: 'toggle',
  arrowleft: 'back',
  arrowright: 'forward',
  m: 'mute',
  c: 'captions',
  f: 'fullscreen',
};

/** What a key does while the player has focus; null for keys the page keeps (Tab, Enter…). */
export function keyAction(key: string): KeyAction | null {
  return keys[key.toLowerCase()] ?? null;
}

/** A chapter of a long video. */
export interface VideoChapter {
  readonly title: string;
  /** Where it opens, in seconds. */
  readonly start: number;
  /** Its number; null for an opening that is not a chapter of its own. */
  readonly number: number | null;
}

/** A video lands a little before the moment it was asked for. */
const landing = 0.05;

/** The chapter playing at a moment; null for a video without chapters. */
export const chapterAt = (chapters: readonly VideoChapter[], time: number): VideoChapter | null =>
  chapters.findLast((chapter) => chapter.start <= time + landing) ?? null;
