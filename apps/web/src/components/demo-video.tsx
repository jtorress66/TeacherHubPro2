import type { Locale } from '@thp/i18n';
import { videoObjectData, type DemoVideo } from '../server/demo-videos.ts';
import { JsonLd } from './json-ld.tsx';
import type { VideoChapter } from './video-player-logic.ts';
import { VideoPlayer } from './video-player.tsx';

/**
 * A narrated demo video in the site's own player, with captions in the page's language, off until
 * the visitor turns them on. Nothing downloads until the visitor presses play; the poster shows
 * meanwhile.
 */
export function DemoVideoPlayer(props: {
  readonly video: DemoVideo;
  readonly locale: Locale;
  readonly label: string;
  readonly fallback: string;
  /** A long video's chapters: listed below it, to jump to. */
  readonly chapters?: readonly VideoChapter[];
  /** For search engines on public pages: the video's title and what it shows. */
  readonly search?: { readonly title: string; readonly description: string };
}) {
  const { video, locale, search } = props;
  return (
    <>
      {search === undefined ? null : (
        <JsonLd data={videoObjectData(video, locale, search.title, search.description)} />
      )}
      <VideoPlayer
        locale={locale}
        src={video.src}
        captions={video.captions}
        poster={video.poster}
        label={props.label}
        fallback={props.fallback}
        chapters={props.chapters ?? []}
      />
    </>
  );
}
