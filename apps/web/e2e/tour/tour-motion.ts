import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { trialDays } from '@thp/domain';
import { createTranslator, type Locale, type MessageKey } from '@thp/i18n';
import { tourChapters, tourSteps } from '../../src/server/demo-tour.ts';
import {
  accentParts,
  cardScene,
  motionFps,
  motionFrames,
  sceneTheme,
  screenScene,
} from '../../src/server/tour-motion.ts';
import { framesDir, type FrameEntry } from './tour-kit.ts';

// Records each video scene's opening motion (apps/web/src/server/tour-motion.ts) frame by frame:
// the scene is drawn on the site's own /demo page (its fonts and colours), every animation is
// paused, and each frame is set to its exact moment before its picture is taken, so every run
// draws the same video. apps/tour-video holds the last frame while the narration plays.

interface MotionScene {
  readonly key: string;
  readonly html: string;
}

const chapterIndex = (chapter: string): number =>
  Math.max(
    0,
    tourChapters.findIndex((c) => c.id === chapter),
  );

function scenesFor(locale: Locale, taken: ReadonlyMap<string, FrameEntry>): MotionScene[] {
  const t = createTranslator(locale);
  const title = (key: string) => t(key as MessageKey);
  const chapterTitles = tourChapters.map((c) => title(`demo.chapters.${c.id}.title`));
  const madeUp = t('demo.video.madeUp');
  const cards: MotionScene[] = [
    {
      key: 'card-intro',
      html: cardScene({
        kicker: 'TeacherHubPro',
        title: t('demo.video.introTitle'),
        text: t('home.tagline'),
        footer: madeUp,
        chips: chapterTitles,
        theme: 'dark',
      }),
    },
    ...tourChapters.map((chapter, index) => ({
      key: `card-chapter-${chapter.id}`,
      html: cardScene({
        kicker: t('demo.chapterNumber', { n: index + 1 }),
        title: title(`demo.chapters.${chapter.id}.title`),
        text: title(`demo.chapters.${chapter.id}.intro`),
        footer: madeUp,
        chips: tourSteps
          .filter((step) => step.chapter === chapter.id)
          .map((step) => title(`demo.steps.${step.id}.title`)),
        theme: sceneTheme(index),
      }),
    })),
    {
      key: 'card-outro',
      html: cardScene({
        kicker: 'TeacherHubPro',
        title: t('demo.video.outroTitle', { days: trialDays }),
        text: 'teacherhubpro.com',
        footer: t('marketing.nav.startTrial'),
        chips: chapterTitles.slice(-6),
        theme: 'dark',
      }),
    },
  ];
  const screens = tourSteps.flatMap((step): MotionScene[] => {
    const entry = taken.get(step.id);
    if (entry === undefined) return [];
    return [
      {
        key: step.id,
        html: screenScene({
          headline: accentParts(title(`demo.steps.${step.id}.title`), locale),
          image: `/__tour/frames/${locale}/${step.id}.png`,
          device: entry.device,
          focus: entry.focus,
          theme: sceneTheme(chapterIndex(step.chapter)),
        }),
      },
    ];
  });
  return [...cards, ...screens];
}

/** Draws one scene and waits for its pictures and fonts, with every animation paused at 0. */
async function drawScene(page: Page, html: string): Promise<void> {
  await page.evaluate(async (markup) => {
    document.body.innerHTML = markup;
    const backgrounds = [...document.querySelectorAll<HTMLElement>('[style*="url("]')]
      .map((el) => /url\("(.+)"\)/u.exec(el.style.backgroundImage)?.[1])
      .filter((src) => src !== undefined);
    await Promise.all([
      ...[...new Set(backgrounds)].map((src) => {
        const image = new Image();
        image.src = src;
        return image.decode();
      }),
      ...[...document.images].map((image) => image.decode()),
      document.fonts.ready,
    ]);
    for (const animation of document.getAnimations()) animation.pause();
  }, html);
}

const at = (page: Page, ms: number) =>
  page.evaluate((time) => {
    for (const animation of document.getAnimations()) animation.currentTime = time;
  }, ms);

/** Records every scene of a language, when frames are wanted. */
export async function drawMotion(
  page: Page,
  locale: Locale,
  taken: ReadonlyMap<string, FrameEntry>,
): Promise<void> {
  if (framesDir === null) return;
  const root = framesDir;
  // The scenes load the captured frames from the folder they were saved in.
  await page.route('**/__tour/**', (route) => {
    const path = new URL(route.request().url()).pathname.replace(/^\/__tour\//u, '');
    return route.fulfill({ body: readFileSync(join(root, path)), contentType: 'image/png' });
  });
  // Video frames are 16:9: 1280 × 720 at 1.5× is 1920 × 1080.
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`/${locale}/demo`);
  await page.waitForLoadState('networkidle');
  for (const scene of scenesFor(locale, taken)) {
    const folder = join(root, 'motion', locale, scene.key);
    mkdirSync(folder, { recursive: true });
    await drawScene(page, scene.html);
    for (let frame = 0; frame < motionFrames; frame += 1) {
      await at(page, (frame * 1000) / motionFps);
      await page.screenshot({
        path: join(folder, `${String(frame).padStart(4, '0')}.jpg`),
        type: 'jpeg',
        quality: 90,
        caret: 'hide',
      });
    }
    await at(page, 60_000);
    await page.screenshot({ path: join(folder, 'hold.png'), caret: 'hide' });
  }
  await page.unroute('**/__tour/**');
}
