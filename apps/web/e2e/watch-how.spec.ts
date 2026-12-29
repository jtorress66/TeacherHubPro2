import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { filmedChapters } from '../src/server/demo-tour.ts';
import { signUp } from './helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`each app page offers its narrated "Watch how" video (${locale})`, async ({ page }) => {
    await signUp(page, locale);

    await page.goto(`/${locale}/app/gradebook`);
    const gradebook = t('demo.chapters.gradebook.title');
    const watch = page.getByTestId('watch-how');
    await expect(watch.locator('summary')).toHaveText(
      `▶ ${t('nav.watchHow', { title: gradebook })}`,
    );
    // Closed until clicked, and nothing downloads until play is pressed.
    const video = watch
      .getByRole('group', { name: t('demo.player.label', { title: gradebook }) })
      .locator('video');
    await expect(video).toBeHidden();
    await watch.locator('summary').click();
    await expect(video).toBeVisible();
    await expect(video).toHaveAttribute('preload', 'none');
    await expect(video.locator('source')).toHaveAttribute(
      'src',
      new RegExp(`/${locale}/\\d+/chapter-gradebook\\.mp4$`, 'u'),
    );
    await expect(video.locator('track')).toHaveAttribute('srclang', locale);

    // Another part of the app gets its own video; Settings has none.
    await page
      .getByRole('link', { name: t('nav.attendance') })
      .first()
      .click();
    await expect(watch.locator('summary')).toContainText(t('demo.chapters.classes.title'));
    await page.goto(`/${locale}/app/settings`);
    await expect(page.getByTestId('watch-how')).toHaveCount(0);
  });

  test(`the help page lists a video tutorial for each part of the app (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/help`);
    await expect(
      page.getByRole('heading', { name: t('marketing.helpPage.videosTitle') }),
    ).toBeVisible();
    const links = page.getByTestId('help-videos').getByRole('link');
    await expect(links).toHaveCount(filmedChapters.length);
    await links.filter({ hasText: t('demo.chapters.gradebook.title') }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/demo#gradebook$`, 'u'));
  });
}
