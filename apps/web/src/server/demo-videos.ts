import type { Locale } from '@thp/i18n';

// The narrated /demo videos, stored on Bunny.net. CI → "Make demo videos" (or "Publish demo
// videos") prints each language's folder; list it here and the /demo page plays that set. A
// language not listed shows the screenshots only.

export const demoVideosHost = 'https://teacherhubpro-videos.b-cdn.net';

/** Each language's published set, as `{locale}/{run number}`. */
export const publishedDemoVideos: Partial<Record<Locale, string>> = {
  en: 'en/50966377713',
  es: 'es/50966377713',
  fr: 'fr/50966377713',
  pt: 'pt/50966377713',
  de: 'de/50966377713',
  it: 'it/50966377713',
  zh: 'zh/50966377713',
};

/** The day the sets above were published (run 50966377713); change it with them. */
export const demoVideosUploadDate = '2026-12-22';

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

/** A video's details as schema.org VideoObject, so search engines can list it as a video. */
export function videoObjectData(
  video: DemoVideo,
  locale: Locale,
  name: string,
  description: string,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name,
    description,
    thumbnailUrl: [video.poster],
    contentUrl: video.src,
    uploadDate: demoVideosUploadDate,
    inLanguage: locale,
    publisher: { '@type': 'Organization', name: 'TeacherHubPro' },
  };
}
