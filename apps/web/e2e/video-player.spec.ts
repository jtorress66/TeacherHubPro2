import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { demoVideosHost } from '../src/server/demo-videos.ts';

const clip = readFileSync(new URL('./fixtures/sample-video.mp4', import.meta.url));
const captions = readFileSync(new URL('./fixtures/sample-captions.vtt', import.meta.url));

/** Plays a 4-second local clip and its captions in place of the published videos. */
async function localVideos(page: Page) {
  await page.route(`${demoVideosHost}/**`, (route) => {
    const url = route.request().url();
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
}
