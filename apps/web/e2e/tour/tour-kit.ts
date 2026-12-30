import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Browser, BrowserContext, Locator, Page } from '@playwright/test';
import type { Locale } from '@thp/i18n';
import {
  tourChapters,
  tourImage,
  tourScreens,
  tourSteps,
  type TourDevice,
  type TourStepId,
} from '../../src/server/demo-tour.ts';
import {
  tourManifest,
  type FrameEntry,
  type FrameFocus,
  type TourManifest,
} from '../../src/server/tour-manifest.ts';

const publicDir = fileURLToPath(new URL('../../public', import.meta.url));

/**
 * Where full-HD frames for the narrated videos go (`TOUR_FRAMES=<folder>`), or null when only the
 * /demo page's screenshots are wanted. apps/tour-video turns the frames into videos.
 */
const framesSetting = process.env.TOUR_FRAMES?.trim() ?? '';
export const framesDir = framesSetting === '' ? null : framesSetting;

/** Laptop screens are drawn at 2× so they stay sharp when a film's camera comes close. */
const desktopScale = 2;

async function tidy(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle');
  // No blinking caret, hover or focus ring in the picture.
  await page.mouse.move(0, 0);
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    // Addresses on screen read as the live site's, not the local test server's.
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      if (node.textContent?.includes('localhost:3100') === true) {
        node.textContent = node.textContent
          .replaceAll('http://localhost:3100', 'https://teacherhubpro.com')
          .replaceAll('localhost:3100', 'teacherhubpro.com');
      }
    }
  });
}

/**
 * Saves the step's screenshot where the /demo page looks for it and, when frames are wanted, a
 * full-HD frame and where its focus area is. Returns the frame's manifest entry.
 */
export async function shot(
  page: Page,
  locale: Locale,
  step: TourStepId,
  device: TourDevice,
  focus?: Locator,
): Promise<FrameEntry> {
  await tidy(page);
  const path = `${publicDir}${tourImage(locale, step)}`;
  mkdirSync(dirname(path), { recursive: true });
  // Laptop screenshots stay 1280 wide on the page; phone ones keep their sharp 2× pixels.
  const scale = device === 'desktop' ? 'css' : 'device';
  await page.screenshot({
    path,
    type: 'jpeg',
    quality: 78,
    scale,
    animations: 'disabled',
    caret: 'hide',
  });
  if (framesDir === null) return { id: step, device, focus: null };

  // A clean frame: the film's camera dives into the focus area (apps/tour-video/src/stage).
  const box = focus === undefined ? await mainPart(page) : await focus.boundingBox();
  const frame = join(framesDir, 'frames', locale, `${step}.png`);
  mkdirSync(dirname(frame), { recursive: true });
  await page.screenshot({ path: frame, animations: 'disabled', caret: 'hide' });
  return {
    id: step,
    device,
    focus:
      box === null
        ? null
        : {
            x: Math.round(box.x),
            y: Math.round(box.y),
            width: Math.round(box.width),
            height: Math.round(box.height),
          },
  };
}

/** What a screen is about when its step names nothing: its first table, form or card in sight. */
const mainPart = (page: Page): Promise<FrameFocus | null> =>
  page.evaluate(() => {
    const parts = document.querySelectorAll(
      'main table, main article, main form, main dl, main fieldset, main .card',
    );
    for (const part of parts) {
      const { x, y, width, height } = part.getBoundingClientRect();
      const seen = Math.min(height, window.innerHeight - y);
      if (y >= 0 && width >= window.innerWidth * 0.3 && seen >= 90 && seen <= 560) {
        return { x, y, width, height: seen };
      }
    }
    return null;
  });

/**
 * Writes what the video tool needs to know about a language's frames. When only some chapters
 * were taken, the others come from the recording already in the folder.
 */
export function writeManifest(locale: Locale, taken: ReadonlyMap<TourStepId, FrameEntry>): void {
  if (framesDir === null) return;
  const path = join(framesDir, 'frames', locale, 'manifest.json');
  const earlier = existsSync(path)
    ? (JSON.parse(readFileSync(path, 'utf8')) as TourManifest)
    : null;
  const manifest = tourManifest(
    locale,
    { chapters: tourChapters, steps: tourSteps },
    taken,
    earlier,
  );
  if ('missing' in manifest) {
    throw new Error(`No recording of these screens: ${manifest.missing.join(', ')}`);
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`);
}

/** Scrolls an element to the top of the screen, so the screenshot shows it and what follows. */
export async function scrollTo(page: Page, selector: Parameters<Page['locator']>[0]) {
  await page
    .locator(selector)
    .first()
    .evaluate((el) => {
      el.scrollIntoView({ block: 'start' });
      window.scrollBy(0, -16);
    });
}

/** A new browser window the size of a laptop or a phone, in the tour's language. */
export async function windowFor(
  browser: Browser,
  locale: Locale,
  device: TourDevice,
): Promise<BrowserContext> {
  const context = await browser.newContext({
    viewport: tourScreens[device],
    deviceScaleFactor: device === 'phone' ? 2 : desktopScale,
    isMobile: device === 'phone',
    hasTouch: device === 'phone',
    locale,
    colorScheme: 'light',
  });
  // The app's own welcome dialog would cover the screens the tour shows.
  await context.addInitScript(() => {
    document.cookie = 'thp_tour_seen=1; path=/; samesite=lax';
  });
  return context;
}
