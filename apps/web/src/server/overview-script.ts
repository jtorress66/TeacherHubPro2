import { trialDays } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';

/** One scene of the overview video: the words on screen and what the narrator says. */
export interface OverviewLine {
  readonly title: string;
  readonly text: string;
}

export interface OverviewScript {
  readonly lines: readonly OverviewLine[];
  readonly closing: string;
}

/** The overview's story, in order. */
const scenes = [
  'night',
  'dawn',
  'prep',
  'review',
  'standards',
  'create',
  'lesson',
  'play',
  'reveal',
  'grading',
  'skills',
  'families',
  'languages',
  'leaders',
] as const;

/**
 * What the overview video says, for the home page's "Read the video script". The video is made
 * from these same words (apps/tour-video/src/script.ts); tests/overview-script.test.ts checks
 * that they agree.
 */
export function overviewScript(locale: Locale): OverviewScript {
  const t = createTranslator(locale);
  return {
    lines: scenes.map((scene) => ({
      title: t(`demo.story.${scene}Show`),
      text: t(`demo.story.${scene}Say`),
    })),
    closing: t('demo.story.finaleSay', { days: trialDays }),
  };
}
