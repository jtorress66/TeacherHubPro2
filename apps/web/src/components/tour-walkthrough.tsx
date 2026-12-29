import Link from 'next/link';
import { createTranslator, type Locale } from '@thp/i18n';
import {
  tourImage,
  tourScreens,
  tourSteps,
  type TourChapterId,
  type TourStepId,
} from '../server/demo-tour.ts';
import { chapterVideo } from '../server/demo-videos.ts';
import { DemoVideoPlayer } from './demo-video.tsx';

/**
 * A feature shown for real: the product tour's narrated video for each chapter, then its
 * screens one by one with what each does, and a link to the full tour. Its heading says how it
 * works, unless the page has its own words for it.
 */
export function TourWalkthrough(props: {
  readonly locale: Locale;
  readonly chapters: readonly TourChapterId[];
  readonly steps: readonly TourStepId[];
  readonly heading?: { readonly title: string; readonly intro: string };
}) {
  const { locale } = props;
  const t = createTranslator(locale);
  const steps = props.steps.flatMap((id) => tourSteps.filter((step) => step.id === id));
  return (
    <>
      {props.chapters.map((chapter) => {
        const video = chapterVideo(locale, chapter);
        const chapterTitle = t(`demo.chapters.${chapter}.title`);
        return video === null ? null : (
          <section key={chapter} className="m-section feature-video">
            <DemoVideoPlayer
              video={video}
              locale={locale}
              label={t('demo.player.label', { title: chapterTitle })}
              fallback={t('demo.player.fallback')}
              search={{
                title: `TeacherHubPro: ${chapterTitle}`,
                description: t(`demo.chapters.${chapter}.intro`),
              }}
            />
          </section>
        );
      })}

      <section className="m-section" aria-labelledby="feature-how">
        <h2 id="feature-how">{props.heading?.title ?? t('marketing.featuresPage.howTitle')}</h2>
        {props.heading === undefined ? null : <p className="tagline">{props.heading.intro}</p>}
        <ol className="demo-tour-steps feature-steps">
          {steps.map((step, index) => {
            const src = tourImage(locale, step.id);
            const screen = tourScreens[step.device];
            const stepTitle = t(`demo.steps.${step.id}.title`);
            return (
              <li key={step.id} className={`demo-tour-step demo-tour-step-${step.device}`}>
                <h3>
                  <span className="demo-tour-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  {stepTitle}
                </h3>
                <p>{t(`demo.steps.${step.id}.text`)}</p>
                <a
                  href={src}
                  className="demo-tour-shot"
                  aria-label={t('demo.enlarge', { title: stepTitle })}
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
        <p className="hint">{t('demo.madeUp')}</p>
        <p>
          <Link href={`/${locale}/demo#${props.chapters[0] ?? ''}`}>
            {t('marketing.featuresPage.tourLink')} →
          </Link>
        </p>
      </section>
    </>
  );
}
