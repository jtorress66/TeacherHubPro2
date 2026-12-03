import { describe, expect, it } from 'vitest';
import { locales } from '@thp/i18n';
import {
  demoVideo,
  demoVideosHost,
  demoVideosUploadDate,
  publishedDemoVideos,
  videoObjectData,
} from './demo-videos.ts';

describe('the demo videos', () => {
  const sets = { es: 'es/46103536948' } as const;

  it('finds a language’s video, captions and poster in the folder its run published', () => {
    expect(demoVideo('es', 'overview', sets)).toEqual({
      src: `${demoVideosHost}/es/46103536948/overview.mp4`,
      captions: `${demoVideosHost}/es/46103536948/overview.vtt`,
      poster: `${demoVideosHost}/es/46103536948/overview.jpg`,
    });
    expect(demoVideo('es', 'chapter-live', sets)?.src).toBe(
      `${demoVideosHost}/es/46103536948/chapter-live.mp4`,
    );
  });

  it('has no video for a language whose videos are not published yet', () => {
    expect(demoVideo('fr', 'overview', sets)).toBeNull();
  });

  it('plays from the CDN in front of the videos’ storage, over https', () => {
    expect(demoVideosHost).toBe('https://teacherhubpro-videos.b-cdn.net');
  });

  it('lists only real languages, each in a folder of its own language', () => {
    for (const [locale, folder] of Object.entries(publishedDemoVideos)) {
      expect(locales).toContain(locale);
      expect(folder).toMatch(new RegExp(`^${locale}/[A-Za-z0-9-]+$`, 'u'));
    }
  });
});

describe('the videos’ details for search engines', () => {
  it('describe a video as schema.org VideoObject, so Google can list it as a video', () => {
    const video = demoVideo('es', 'overview', { es: 'es/46781709935' });
    if (video === null) throw new Error('no video');
    expect(videoObjectData(video, 'es', 'TeacherHubPro en dos minutos', 'Un recorrido.')).toEqual({
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: 'TeacherHubPro en dos minutos',
      description: 'Un recorrido.',
      thumbnailUrl: [video.poster],
      contentUrl: video.src,
      uploadDate: demoVideosUploadDate,
      inLanguage: 'es',
      publisher: { '@type': 'Organization', name: 'TeacherHubPro' },
    });
  });

  it('give the day the published set went up, as a date', () => {
    expect(demoVideosUploadDate).toMatch(/^\d{4}-\d{2}-\d{2}$/u);
  });
});
