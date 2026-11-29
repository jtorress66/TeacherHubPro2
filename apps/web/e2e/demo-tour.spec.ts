import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { tourChapters, tourSteps } from '../src/server/demo-tour.ts';
import { demoVideo } from '../src/server/demo-videos.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a visitor takes the product tour from the home page, step by step (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);
    await page.getByRole('link', { name: t('marketing.home.fullTour') }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/demo$`, 'u'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('demo.title'));

    // Every chapter is listed and reachable from the contents.
    const contents = page.getByRole('navigation', { name: t('demo.contents') });
    await expect(contents.getByRole('link')).toHaveCount(tourChapters.length);
    await contents.getByRole('link', { name: t('demo.chapters.live.title') }).click();
    await expect(page).toHaveURL(/#live$/u);
    const live = page.getByRole('region', { name: t('demo.chapters.live.title') });
    await expect(live.getByRole('heading', { level: 3 })).toHaveCount(
      tourSteps.filter((s) => s.chapter === 'live').length,
    );

    // Each step shows its screenshot, taken in the page's language.
    const reveal = live.getByRole('img', { name: t('demo.steps.liveReveal.alt') });
    await reveal.scrollIntoViewIfNeeded();
    await expect(reveal).toHaveAttribute('src', `/tour/${locale}/liveReveal.jpg`);
    expect(await reveal.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

    const violations = (
      await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze()
    ).violations;
    expect(violations).toEqual([]);
  });

  test(`the narrated videos play with captions where the language has them (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/demo`);
    const overview = demoVideo(locale, 'overview');
    const players = page.locator('video');
    if (overview === null) {
      // Until a language's videos are published, its tour shows the screenshots only.
      await expect(players).toHaveCount(0);
      return;
    }
    await expect(players).toHaveCount(tourChapters.length + 1);
    const label = t('demo.player.label', { title: t('demo.video.introTitle') });
    const player = page.getByLabel(label);
    await expect(player).toHaveAttribute('poster', overview.poster);
    await expect(player).toHaveAttribute('preload', 'none');
    await expect(player.locator('source')).toHaveAttribute('src', overview.src);
    const captions = player.locator('track');
    await expect(captions).toHaveAttribute('src', overview.captions);
    await expect(captions).toHaveAttribute('srclang', locale);
    // Captions are there for whoever turns them on (CC), but start off.
    await expect(captions).not.toHaveAttribute('default');
    const live = page.getByRole('region', { name: t('demo.chapters.live.title') });
    await expect(
      live.getByLabel(t('demo.player.label', { title: t('demo.chapters.live.title') })),
    ).toHaveCount(1);
  });

  test(`the site menu leads to the tour (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}/pricing`);
    const nav = page.getByRole('navigation', { name: t('marketing.nav.label') });
    await nav.getByRole('link', { name: t('marketing.nav.demo') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('demo.title'));
  });
}
