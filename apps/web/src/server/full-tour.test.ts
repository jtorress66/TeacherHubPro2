import { describe, expect, it } from 'vitest';
import { createTranslator } from '@thp/i18n';
import { filmedChapters } from './demo-tour.ts';
import { publishedDemoVideos } from './demo-videos.ts';
import { fullTour, fullTourTimes } from './full-tour.ts';

describe('the full tour, all chapters in one video', () => {
  const starts = [0, ...filmedChapters.map((_, i) => 100 + i * 60)];
  const times = { es: { starts, seconds: 1719 } };
  const sets = { es: 'es/1', fr: 'fr/1' };

  it('gives the video with its story and every chapter, numbered as on the page', () => {
    const t = createTranslator('es');
    const tour = fullTour('es', sets, times);
    expect(tour?.video.src).toMatch(/\/es\/1\/full\.mp4$/u);
    expect(tour?.minutes).toBe(29);
    expect(tour?.chapters).toHaveLength(filmedChapters.length + 1);
    expect(tour?.chapters[0]).toEqual({
      title: t('demo.video.introTitle'),
      start: 0,
      number: null,
    });
    expect(tour?.chapters[1]).toEqual({
      title: t('demo.chapters.start.title'),
      start: 100,
      number: 1,
    });
  });

  it('shows nothing for a language whose full tour is not published', () => {
    expect(fullTour('fr', sets, times)).toBeNull();
    expect(fullTour('es', {}, times)).toBeNull();
  });

  it('knows where every chapter opens, in every language with videos', () => {
    expect(Object.keys(fullTourTimes).sort()).toEqual(Object.keys(publishedDemoVideos).sort());
    for (const { starts: opens, seconds } of Object.values(fullTourTimes)) {
      expect(opens).toHaveLength(filmedChapters.length + 1);
      expect(opens[0]).toBe(0);
      expect([...opens, seconds]).toEqual([...opens, seconds].sort((a, b) => a - b));
      expect(new Set(opens).size).toBe(opens.length);
    }
  });
});
