import { trialDays } from '@thp/domain';
import { createTranslator, type Locale, type MessageKey } from '@thp/i18n';
import { tourChapters } from './demo-tour.ts';

/** One chapter of the overview video: its title card and what the narrator says. */
export interface OverviewChapterLine {
  readonly title: string;
  readonly text: string;
}

export interface OverviewScript {
  readonly welcome: string;
  readonly chapters: readonly OverviewChapterLine[];
  readonly closing: string;
}

/**
 * What the two-minute overview video says, for the home page's "Read the video script". The
 * video is made from these same /demo words (apps/tour-video/src/script.ts), so they agree.
 */
export function overviewScript(locale: Locale): OverviewScript {
  const t = createTranslator(locale);
  return {
    welcome: t('demo.video.introLine'),
    chapters: tourChapters.map((chapter) => ({
      title: t(`demo.chapters.${chapter.id}.title` as MessageKey),
      text: t(`demo.chapters.${chapter.id}.intro` as MessageKey),
    })),
    closing: t('demo.video.outroLine', { days: trialDays }),
  };
}
