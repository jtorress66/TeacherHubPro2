import { expect, type Browser, type Locator, type Page } from '@playwright/test';
import type { Locale, Translate } from '@thp/i18n';
import { tourSteps, type TourStepId } from '../../src/server/demo-tour.ts';
import type { FrameEntry } from '../../src/server/tour-manifest.ts';
import { shot } from './tour-kit.ts';
import type { TourWords } from './tour-words.ts';

/** How long an AI job may take: real Claude drafting a whole week takes minutes. */
export const worker = { timeout: process.env.TOUR_AI === 'claude' ? 6 * 60_000 : 90_000 };

/**
 * Waits for an AI job's page to open its result; if the job fails, stops at once with the
 * message it shows instead of waiting out the whole time (a paid run once lost an hour so).
 */
export async function jobResult(page: Page, result: RegExp): Promise<void> {
  const failed = page.locator('p.alert[role="alert"]');
  const state = async () => {
    if (result.test(page.url())) return 'done';
    return (await failed.isVisible()) ? `failed: ${(await failed.textContent()) ?? ''}` : 'waiting';
  };
  await expect.poll(state, { ...worker, intervals: [2000] }).not.toBe('waiting');
  expect(await state(), 'the AI job').toBe('done');
}

/** What the tour's teacher has made so far, and where the screenshots go. */
export interface Tour {
  readonly locale: Locale;
  readonly t: Translate;
  readonly words: TourWords;
  readonly page: Page;
  readonly browser: Browser;
  readonly taken: Map<TourStepId, FrameEntry>;
  /** The sample class's page. */
  sampleClass: string;
  /** The imported class's page. */
  importedClass: string;
  /** Student links by first name; a link is shown only once, when it is made. */
  readonly links: Map<string, string>;
}

/** `TOUR_CHAPTERS=courses` takes only those chapters again; empty takes them all. */
const chosen = (process.env.TOUR_CHAPTERS ?? '').split(/[\s,]+/u).filter(Boolean);
export const takesChapter = (chapter: string): boolean =>
  chosen.length === 0 || chosen.includes(chapter);

/** Screenshots a step; `focus` is what the video pops out of the screen. */
export const take = async (
  tour: Tour,
  step: TourStepId,
  { page = tour.page, focus }: { readonly page?: Page; readonly focus?: Locator } = {},
) => {
  const { device, chapter } = tourSteps.find((s) => s.id === step) ?? {
    device: 'desktop' as const,
    chapter: '',
  };
  if (!takesChapter(chapter)) return;
  tour.taken.set(step, await shot(page, tour.locale, step, device, focus));
};

/** Scrolls an element to the top of the screen, as `scrollTo` does for a selector. */
export async function reveal(element: Locator): Promise<void> {
  await element.first().evaluate((el) => {
    el.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -16);
  });
}
