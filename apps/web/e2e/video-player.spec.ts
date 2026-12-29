import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page, type Route } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { filmedChapters } from '../src/server/demo-tour.ts';
import { demoVideosHost } from '../src/server/demo-videos.ts';
import { fullTour } from '../src/server/full-tour.ts';

const clip = readFileSync(new URL('./fixtures/sample-video.mp4', import.meta.url));
/** 25 minutes of plain blue, for a video with chapters. */
const longClip = readFileSync(new URL('./fixtures/long-video.mp4', import.meta.url));
const captions = readFileSync(new URL('./fixtures/sample-captions.vtt', import.meta.url));

/** Answers with the part of the clip the browser asks for, as a video host does, so it can jump. */
function playable(route: Route, body: Buffer) {
  const [, first = '0', last = ''] =
    /bytes=(\d+)-(\d*)/u.exec(route.request().headers().range ?? '') ?? [];
  const from = Number(first);
  const to = last === '' ? body.length - 1 : Number(last);
  return route.fulfill({
    status: 206,
    body: body.subarray(from, to + 1),
    contentType: 'video/mp4',
    headers: {
      'accept-ranges': 'bytes',
      'access-control-allow-origin': '*',
      'content-range': `bytes ${String(from)}-${String(to)}/${String(body.length)}`,
    },
  });
}

/** Plays a 4-second local clip and its captions in place of the published videos. */
async function localVideos(page: Page) {
  await page.route(`${demoVideosHost}/**`, (route) => {
    const url = route.request().url();
    if (url.endsWith('/full.mp4')) return playable(route, longClip);
    if (url.endsWith('.mp4')) {
      return route.fulfill({ body: clip, contentType: 'video/mp4' });
    }
    if (url.endsWith('.vtt')) {
      return route.fulfill({
        body: captions,
        contentType: 'text/vtt',
        headers: { 'access-control-allow-origin': '*' },
      });
    }
    return route.fulfill({ status: 404 });
  });
}

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('.m-video').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`the demo video plays in the site's own player (${locale})`, async ({ page }) => {
    await localVideos(page);
    await page.goto(`/${locale}`);
    const section = page.getByRole('region', { name: t('marketing.video.title') });
    const player = section.getByRole('group', {
      name: t('demo.player.label', { title: t('demo.video.introTitle') }),
    });
    const video = player.locator('video');
    // The browser's own controls give way to the player's; it still never plays by itself.
    await expect(video).not.toHaveAttribute('controls');
    await expect(video).toHaveAttribute('preload', 'none');
    await expect(video).not.toHaveAttribute('autoplay');
    await expect(section.getByText(t('demo.player.chipCaptions'), { exact: true })).toBeVisible();
    expect(await axe(page)).toEqual([]);
    // Before it starts, the hidden control bar is out of reach: only the big button is there.
    const position = player.getByRole('slider', { name: t('demo.player.position') });
    await position.focus();
    await expect(position).not.toBeFocused();

    // The big button plays it; the bar then shows the time going on.
    await player.getByRole('button', { name: t('demo.player.playVideo') }).click();
    const pause = player.getByRole('button', { name: t('demo.player.pause') });
    await expect(pause).toBeVisible();
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
      .toBeGreaterThan(0.3);
    await expect(player.getByRole('slider', { name: t('demo.player.position') })).toBeVisible();

    // Captions start off and show in the player's box once turned on.
    const captionsOn = player.getByRole('button', { name: t('demo.player.captionsOn') });
    await expect(captionsOn).toHaveAttribute('aria-pressed', 'false');
    await captionsOn.click();
    await expect(
      player.getByRole('button', { name: t('demo.player.captionsOff') }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(player.getByTestId('video-caption')).toHaveText('Sample caption for the test');

    // Speed steps up from normal.
    await player.getByRole('button', { name: t('demo.player.speed', { rate: '1' }) }).click();
    await expect(
      player.getByRole('button', { name: t('demo.player.speed', { rate: '1.25' }) }),
    ).toBeVisible();
    expect(await video.evaluate((v: HTMLVideoElement) => v.playbackRate)).toBe(1.25);
    expect(await axe(page)).toEqual([]);

    // Keys work while the player has focus: M mutes, K pauses.
    await pause.focus();
    await page.keyboard.press('m');
    await expect(player.getByRole('button', { name: t('demo.player.unmute') })).toBeVisible();
    await page.keyboard.press('k');
    await expect(
      player.getByRole('button', { name: t('demo.player.play'), exact: true }),
    ).toBeVisible();
    expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    await page.screenshot({ path: test.info().outputPath(`player-${locale}.png`) });
  });

  test(`the full tour plays from the chapter a visitor chooses (${locale})`, async ({ page }) => {
    await localVideos(page);
    await page.goto(`/${locale}/demo`);
    const tour = fullTour(locale);
    if (tour === null) throw new Error('no full tour');
    const section = page.getByRole('region', { name: t('demo.video.fullTitle') });
    await expect(
      section.getByText(
        t('demo.video.fullText', { count: filmedChapters.length, minutes: tour.minutes }),
      ),
    ).toBeVisible();
    const chapters = section.getByRole('list', { name: t('demo.contents') });
    await expect(chapters.getByRole('button')).toHaveCount(filmedChapters.length + 1);

    // Choosing a chapter plays the video from there, and the list and the bar say where it is.
    const video = section.locator('video');
    const at = () => video.evaluate((v: HTMLVideoElement) => v.currentTime);
    const opens = (id: 'live' | 'gradebook') =>
      tour.chapters[filmedChapters.findIndex((chapter) => chapter.id === id) + 1]?.start ?? 0;
    const live = chapters.getByRole('button', { name: t('demo.chapters.live.title') });
    await live.click();
    await expect.poll(at).toBeGreaterThan(opens('live') + 0.2);
    expect(await at()).toBeLessThan(opens('live') + 20);
    await expect(live).toHaveAttribute('aria-current', 'true');
    await expect(section.getByTestId('video-chapter')).toHaveText(t('demo.chapters.live.title'));

    const gradebook = chapters.getByRole('button', { name: t('demo.chapters.gradebook.title') });
    await gradebook.click();
    await expect.poll(at).toBeLessThan(opens('gradebook') + 20);
    expect(await at()).toBeGreaterThanOrEqual(opens('gradebook') - 0.1);
    await expect(gradebook).toHaveAttribute('aria-current', 'true');
    await expect(live).not.toHaveAttribute('aria-current');
    const violations = (
      await new AxeBuilder({ page })
        .include('.demo-tour-full')
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze()
    ).violations;
    expect(violations).toEqual([]);
    await section.screenshot({ path: test.info().outputPath(`full-${locale}.png`) });

    // On a phone the chapters are a strip to swipe; the page itself never runs off the screen.
    await page.setViewportSize({ width: 320, height: 720 });
    await section.scrollIntoViewIfNeeded();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
    // Every button of the bar fits in the picture, full screen included.
    const right = async (part: Locator) => {
      const box = await part.boundingBox();
      return (box?.x ?? 0) + (box?.width ?? 0);
    };
    const fullScreen = section.getByRole('button', { name: t('demo.player.fullscreen') });
    expect(await right(fullScreen)).toBeLessThan(await right(video));
    await section.screenshot({ path: test.info().outputPath(`full-phone-${locale}.png`) });
  });
}
