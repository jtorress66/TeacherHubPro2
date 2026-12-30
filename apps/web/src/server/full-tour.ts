import { createTranslator, type Locale } from '@thp/i18n';
import type { VideoChapter } from '../components/video-player-logic.ts';
import { filmedChapters } from './demo-tour.ts';
import { demoVideo, publishedDemoVideos, type DemoVideo } from './demo-videos.ts';

// The full tour: the overview's story, then every chapter, in one video.

interface TourTimes {
  /** Where the story and then each chapter opens, in seconds. */
  readonly starts: readonly number[];
  readonly seconds: number;
}

/** From each published run's `videos-full.json`; change them with the folders in demo-videos.ts. */
export const fullTourTimes: Partial<Record<Locale, TourTimes>> = {
  en: {
    starts: [
      0, 90.4, 141.1, 192.3, 289.4, 354.1, 434.9, 469.3, 541.2, 569.5, 684.9, 830.5, 899.6, 962.9,
      1127.5, 1144.9, 1184.2, 1321.2, 1350.5,
    ],
    seconds: 1407.8,
  },
  es: {
    starts: [
      0, 104.6, 170.2, 236, 354.5, 433.9, 535.8, 583, 673.6, 709, 854.9, 1044.9, 1129.9, 1214.8,
      1425.4, 1446.3, 1494.3, 1666.4, 1704.7,
    ],
    seconds: 1775.1,
  },
  fr: {
    starts: [
      0, 102.8, 166, 229.8, 344.9, 424.4, 527.3, 568.5, 654.3, 689.5, 821.9, 998.9, 1075.1, 1155.6,
      1361.6, 1385.5, 1428.4, 1593.9, 1630.6,
    ],
    seconds: 1696.6,
  },
  pt: {
    starts: [
      0, 103.7, 172.2, 236.4, 362.1, 443.1, 543.5, 586.9, 676.9, 711.6, 851.5, 1040.5, 1127.2,
      1205.2, 1418.1, 1440.7, 1484.4, 1656.1, 1697.5,
    ],
    seconds: 1768.1,
  },
  de: {
    starts: [
      0, 100.7, 174.7, 245.7, 368.8, 450, 554.3, 597.3, 684.8, 721.3, 861.4, 1049.9, 1133.2, 1211.6,
      1436.1, 1454.8, 1499.6, 1662.1, 1701.7,
    ],
    seconds: 1774.7,
  },
  it: {
    starts: [
      0, 107.5, 176.4, 240.5, 363.3, 435.9, 536.1, 578.4, 670.1, 702.6, 844.4, 1028.6, 1112.4,
      1192.5, 1406.6, 1428, 1473.8, 1640.9, 1679.6,
    ],
    seconds: 1752.2,
  },
  zh: {
    starts: [
      0, 106.5, 176, 245.6, 360.8, 443.4, 540.2, 584, 669.3, 701.5, 842.5, 1035, 1115.7, 1196.5,
      1405.7, 1428.2, 1473.6, 1636.3, 1676.6,
    ],
    seconds: 1752.3,
  },
};

export interface FullTour {
  readonly video: DemoVideo;
  readonly chapters: readonly VideoChapter[];
  readonly minutes: number;
}

/** A language's full tour; null until it is published. */
export function fullTour(
  locale: Locale,
  sets: Partial<Record<Locale, string>> = publishedDemoVideos,
  times: Partial<Record<Locale, TourTimes>> = fullTourTimes,
): FullTour | null {
  const video = demoVideo(locale, 'full', sets);
  const known = times[locale];
  if (video === null || known === undefined) return null;
  const t = createTranslator(locale);
  const titles = [
    t('demo.video.introTitle'),
    ...filmedChapters.map((chapter) => t(`demo.chapters.${chapter.id}.title`)),
  ];
  return {
    video,
    chapters: titles.map((title, i) => ({
      title,
      start: known.starts[i] ?? 0,
      number: i === 0 ? null : i,
    })),
    minutes: Math.round(known.seconds / 60),
  };
}
