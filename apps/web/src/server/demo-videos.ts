import type { Locale } from '@thp/i18n';

// The narrated /demo videos, stored on Bunny.net. CI → "Make demo videos" (or "Publish demo
// videos") prints each language's folder; list it here and the /demo page plays that set. A
// language not listed shows the screenshots only.

export const demoVideosHost = 'https://teacherhubpro-videos.b-cdn.net';

/** Each language's published set, as `{locale}/{run number}`. */
export const publishedDemoVideos: Partial<Record<Locale, string>> = {
  en: 'en/46103536948',
  es: 'es/46213202741',
  fr: 'fr/46213202741',
  pt: 'pt/46213202741',
  de: 'de/46213202741',
  it: 'it/46213202741',
  zh: 'zh/46213202741',
};

export interface DemoVideo {
  readonly src: string;
  readonly captions: string;
  readonly poster: string;
}

/** `overview`, or `chapter-{id}` for a chapter's video. */
export function demoVideo(
  locale: Locale,
  id: string,
  sets: Partial<Record<Locale, string>> = publishedDemoVideos,
): DemoVideo | null {
  const folder = sets[locale];
  if (folder === undefined) return null;
  const base = `${demoVideosHost}/${folder}/${id}`;
  return { src: `${base}.mp4`, captions: `${base}.vtt`, poster: `${base}.jpg` };
}
