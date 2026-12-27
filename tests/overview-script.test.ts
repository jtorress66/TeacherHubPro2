import { describe, expect, it } from 'vitest';
import { trialDays } from '@thp/domain';
import { locales } from '@thp/i18n';
import { planVideos } from '../apps/tour-video/src/script.ts';
import { tourChapters, tourSteps } from '../apps/web/src/server/demo-tour.ts';
import { overviewScript } from '../apps/web/src/server/overview-script.ts';

describe('the overview video and the script the home page prints beside it', () => {
  it.each(locales)('say the same words (%s)', (locale) => {
    const manifest = {
      locale,
      chapters: tourChapters,
      steps: tourSteps.map(({ id, chapter, device }) => ({ id, chapter, device, focus: null })),
    };
    const film = planVideos(
      { ...manifest, chapters: [...manifest.chapters] },
      locale,
      trialDays,
    )[0];
    const page = overviewScript(locale);
    expect(film?.scenes.map((scene) => scene.narration)).toEqual([
      ...page.lines.map((line) => line.text),
      page.closing,
    ]);
  });
});
