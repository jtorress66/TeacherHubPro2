import { createTranslator, type Locale } from '@thp/i18n';
import { demoVideo, publishedDemoVideos } from '../server/demo-videos.ts';
import { overviewScript } from '../server/overview-script.ts';
import { DemoVideoPlayer } from './demo-video.tsx';
import { YouTubeChannelLink } from './social-links.tsx';

/**
 * The home page's two-minute overview: the same narrated video as /demo and YouTube, in the
 * visitor's language. It never plays by itself and loads nothing until played; captions are one
 * click away (CC), and the full script sits below it. A language without videos shows nothing.
 */
export function IntroVideo({ locale }: { readonly locale: Locale }) {
  const video = demoVideo(locale, 'overview');
  if (video === null) return null;
  const t = createTranslator(locale);
  const script = overviewScript(locale);
  return (
    <section className="m-section" aria-labelledby="video-heading">
      <h2 id="video-heading">{t('marketing.video.title')}</h2>
      <div className="m-video">
        <DemoVideoPlayer
          video={video}
          locale={locale}
          label={t('demo.player.label', { title: t('demo.video.introTitle') })}
          fallback={t('demo.player.fallback')}
          search={{ title: t('demo.video.introTitle'), description: t('demo.metaDescription') }}
        />
      </div>
      <div className="vp-info">
        <ul className="vp-chips" aria-label={t('demo.video.introTitle')}>
          <li className="vp-chip vp-chip-brand">{t('demo.player.chipRealScreens')}</li>
          <li className="vp-chip">
            {t('demo.player.chipLanguages', {
              count: Object.keys(publishedDemoVideos).length,
            })}
          </li>
          <li className="vp-chip">{t('demo.player.chipCaptions')}</li>
        </ul>
        <p>{t('marketing.video.note')}</p>
        <details className="m-video-script">
          <summary>{t('marketing.video.scriptTitle')}</summary>
          <p>{script.welcome}</p>
          {script.chapters.map((chapter) => (
            <p key={chapter.title}>
              <strong>{chapter.title}</strong>
              <br />
              {chapter.text}
            </p>
          ))}
          <p>{script.closing}</p>
        </details>
      </div>
      <YouTubeChannelLink t={t} />
    </section>
  );
}
