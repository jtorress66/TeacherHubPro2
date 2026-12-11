import { localeInfo, type Locale } from '@thp/i18n';
import { videoObjectData, type DemoVideo } from '../server/demo-videos.ts';
import { JsonLd } from './json-ld.tsx';

/**
 * A narrated demo video with captions in the page's language, off until the visitor turns them on
 * (CC). Nothing downloads until the
 * visitor presses play; the poster shows meanwhile.
 */
export function DemoVideoPlayer(props: {
  readonly video: DemoVideo;
  readonly locale: Locale;
  readonly label: string;
  readonly fallback: string;
  /** For search engines on public pages: the video's title and what it shows. */
  readonly search?: { readonly title: string; readonly description: string };
}) {
  const { video, locale, search } = props;
  return (
    <>
      {search === undefined ? null : (
        <JsonLd data={videoObjectData(video, locale, search.title, search.description)} />
      )}
      <video
        className="demo-tour-video"
        controls
        preload="none"
        playsInline
        poster={video.poster}
        crossOrigin="anonymous"
        aria-label={props.label}
        width={1920}
        height={1080}
      >
        <source src={video.src} type="video/mp4" />
        <track
          kind="captions"
          src={video.captions}
          srcLang={locale}
          label={localeInfo[locale].nativeName}
        />
        {props.fallback}
      </video>
    </>
  );
}
