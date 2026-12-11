'use client';

import { usePathname } from 'next/navigation';
import type { Locale } from '@thp/i18n';
import type { TourChapterId } from '../server/demo-tour.ts';
import type { DemoVideo } from '../server/demo-videos.ts';
import { chapterForPath } from '../server/help-videos.ts';
import { DemoVideoPlayer } from './demo-video.tsx';

export interface WatchHowVideo {
  readonly video: DemoVideo;
  /** "Watch how: Gradebook", the button's words. */
  readonly summary: string;
  /** What a screen reader announces for the player. */
  readonly label: string;
}

/**
 * "Watch how" on each app page: the narrated /demo video for this part of the app, with captions,
 * in the teacher's language. Closed until clicked, and nothing downloads until play is pressed.
 */
export function WatchHow(props: {
  readonly locale: Locale;
  readonly videos: Partial<Record<TourChapterId, WatchHowVideo>>;
  readonly fallback: string;
}) {
  const chapter = chapterForPath(usePathname());
  const entry = chapter === null ? undefined : props.videos[chapter];
  if (entry === undefined) return null;
  return (
    <details className="watch-how no-print" key={chapter} data-testid="watch-how">
      <summary>
        <span aria-hidden="true">▶</span> {entry.summary}
      </summary>
      <DemoVideoPlayer
        video={entry.video}
        locale={props.locale}
        label={entry.label}
        fallback={props.fallback}
      />
    </details>
  );
}
