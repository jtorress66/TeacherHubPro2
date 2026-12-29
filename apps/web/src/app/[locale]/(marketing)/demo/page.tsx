import type { Metadata } from 'next';
import Link from 'next/link';
import { createTranslator } from '@thp/i18n';
import { TrialCta } from '../../../../components/marketing-sections.tsx';
import { DemoVideoPlayer } from '../../../../components/demo-video.tsx';
import { MarketingShell } from '../../../../components/marketing-shell.tsx';
import { YouTubeChannelLink } from '../../../../components/social-links.tsx';
import {
  filmedChapters,
  tourChapters,
  tourImage,
  tourScreens,
  tourSteps,
} from '../../../../server/demo-tour.ts';
import { chapterVideo, demoVideo } from '../../../../server/demo-videos.ts';
import { fullTour } from '../../../../server/full-tour.ts';
import { marketingMetadata } from '../../../../server/marketing-metadata.ts';
import { localeFrom, type LocaleParams } from '../../locale-param.ts';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return marketingMetadata(
    await localeFrom(props),
    '/demo',
    'demo.metaTitle',
    'demo.metaDescription',
  );
}

/** The product tour: every part of the app, step by step, with a screenshot of each. */
export default async function DemoPage(props: LocaleParams) {
  const locale = await localeFrom(props);
  const t = createTranslator(locale);
  const overview = demoVideo(locale, 'overview');
  const full = fullTour(locale);
  return (
    <MarketingShell locale={locale} path="/demo">
      <section className="m-section m-intro">
        <h1>{t('demo.title')}</h1>
        <p className="tagline">{t('demo.intro', { steps: tourSteps.length })}</p>
        <p>
          <Link href={`/${locale}/signup`} className="button accent large">
            {t('marketing.nav.startTrial')}
          </Link>{' '}
          <Link href={`/${locale}/try`} className="button large secondary">
            {t('sampleSchool.tryButton')}
          </Link>
        </p>
      </section>
      {overview && (
        <section className="demo-tour-overview" aria-labelledby="demo-tour-overview">
          <h2 id="demo-tour-overview">{t('demo.video.introTitle')}</h2>
          <DemoVideoPlayer
            video={overview}
            locale={locale}
            label={t('demo.player.label', { title: t('demo.video.introTitle') })}
            fallback={t('demo.player.fallback')}
            search={{ title: t('demo.video.introTitle'), description: t('demo.metaDescription') }}
          />
        </section>
      )}
      {full && (
        <section className="demo-tour-overview demo-tour-full" aria-labelledby="demo-tour-full">
          <h2 id="demo-tour-full">{t('demo.video.fullTitle')}</h2>
          <p>{t('demo.video.fullText', { count: filmedChapters.length, minutes: full.minutes })}</p>
          <DemoVideoPlayer
            video={full.video}
            locale={locale}
            label={t('demo.player.label', { title: t('demo.video.fullTitle') })}
            fallback={t('demo.player.fallback')}
            chapters={full.chapters}
            search={{ title: t('demo.video.fullTitle'), description: t('demo.metaDescription') }}
          />
        </section>
      )}
      <YouTubeChannelLink t={t} />
      <div className="demo-tour">
        <nav aria-labelledby="demo-tour-contents" className="demo-tour-contents card">
          <h2 id="demo-tour-contents">{t('demo.contents')}</h2>
          <ol>
            {tourChapters.map((chapter) => (
              <li key={chapter.id}>
                <a href={`#${chapter.id}`}>{t(`demo.chapters.${chapter.id}.title`)}</a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="demo-tour-chapters">
          {tourChapters.map((chapter, index) => {
            const title = t(`demo.chapters.${chapter.id}.title`);
            const video = chapterVideo(locale, chapter.id);
            return (
              <section key={chapter.id} id={chapter.id} aria-labelledby={`${chapter.id}-heading`}>
                <p className="demo-tour-kicker">{t('demo.chapterNumber', { n: index + 1 })}</p>
                <h2 id={`${chapter.id}-heading`}>{title}</h2>
                <p className="tagline">{t(`demo.chapters.${chapter.id}.intro`)}</p>
                {video && (
                  <DemoVideoPlayer
                    video={video}
                    locale={locale}
                    label={t('demo.player.label', { title })}
                    fallback={t('demo.player.fallback')}
                    search={{
                      title: `TeacherHubPro: ${title}`,
                      description: t(`demo.chapters.${chapter.id}.intro`),
                    }}
                  />
                )}
                <ol className="demo-tour-steps">
                  {tourSteps
                    .filter((step) => step.chapter === chapter.id)
                    .map((step) => {
                      const src = tourImage(locale, step.id);
                      const screen = tourScreens[step.device];
                      return (
                        <li
                          key={step.id}
                          className={`demo-tour-step demo-tour-step-${step.device}`}
                          id={`step-${step.id}`}
                        >
                          <h3>
                            <span className="demo-tour-number" aria-hidden="true">
                              {step.number}
                            </span>
                            {t(`demo.steps.${step.id}.title`)}
                          </h3>
                          <p>{t(`demo.steps.${step.id}.text`)}</p>
                          <a
                            href={src}
                            className="demo-tour-shot"
                            aria-label={t('demo.enlarge', {
                              title: t(`demo.steps.${step.id}.title`),
                            })}
                          >
                            <img
                              src={src}
                              alt={t(`demo.steps.${step.id}.alt`)}
                              width={screen.width}
                              height={screen.height}
                              loading="lazy"
                              decoding="async"
                            />
                          </a>
                        </li>
                      );
                    })}
                </ol>
              </section>
            );
          })}
        </div>
      </div>
      <p className="hint demo-tour-note">{t('demo.madeUp')}</p>
      <TrialCta locale={locale} />
    </MarketingShell>
  );
}
