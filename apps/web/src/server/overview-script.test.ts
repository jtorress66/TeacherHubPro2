import { describe, expect, it } from 'vitest';
import { trialDays } from '@thp/domain';
import { createTranslator, locales, type MessageKey } from '@thp/i18n';
import { tourChapters } from './demo-tour.ts';
import { overviewScript } from './overview-script.ts';

describe('the two-minute overview video’s script', () => {
  it('opens with the welcome, says each chapter in tour order, and closes with the trial', () => {
    const t = createTranslator('en');
    const script = overviewScript('en');
    expect(script.welcome).toBe(t('demo.video.introLine'));
    expect(script.chapters).toEqual(
      tourChapters.map((chapter) => ({
        title: t(`demo.chapters.${chapter.id}.title` as MessageKey),
        text: t(`demo.chapters.${chapter.id}.intro` as MessageKey),
      })),
    );
    expect(script.closing).toBe(t('demo.video.outroLine', { days: trialDays }));
  });

  it('is in the page’s language, with the real trial length', () => {
    for (const locale of locales) {
      const t = createTranslator(locale);
      const script = overviewScript(locale);
      expect(script.welcome).toBe(t('demo.video.introLine'));
      expect(script.closing).toContain(String(trialDays));
    }
  });
});
