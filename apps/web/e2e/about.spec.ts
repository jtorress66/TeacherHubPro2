import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { catalogs } from '@thp/i18n';
import {
  aboutMessage,
  aboutPurpose,
  aboutSections,
  aboutValues,
} from '../src/server/about-page.ts';

for (const locale of ['en', 'es'] as const) {
  const about = catalogs[locale].about;

  test(`the menu at the top of the home page leads to the About page (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);
    const menu = page.getByRole('navigation', { name: catalogs[locale].marketing.nav.label });
    await menu.getByRole('link', { name: about.footerLink }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/about$`, 'u'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(about.title);
  });

  test(`the footer leads to the founder’s full biography (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await page.locator('footer').getByRole('link', { name: about.footerLink }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/about$`, 'u'));

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(about.title);
    await expect(page.getByRole('img', { name: about.photoAlt })).toBeVisible();
    await expect(page.getByText(about.role)).toBeVisible();
    // The mission, the vision and the core values come before the biography.
    const purpose = page.getByRole('region', { name: about.purposeTitle });
    for (const id of aboutPurpose) {
      await expect(
        purpose.getByRole('heading', { level: 3, name: about[`${id}Title`] }),
      ).toBeVisible();
      await expect(purpose.getByText(about[id], { exact: true })).toBeVisible();
    }
    const values = purpose.getByRole('list', { name: about.valuesTitle });
    await expect(values.getByRole('listitem')).toHaveText(
      aboutValues.map(({ id }) => about[`value_${id}`]),
    );
    // Every section and every paragraph, nothing shortened.
    for (const section of aboutSections) {
      await expect(
        page.getByRole('heading', { level: 2, name: about[`${section.id}Title`] }),
      ).toBeVisible();
      for (const key of section.paragraphs) {
        await expect(page.getByText(about[key], { exact: true })).toHaveCount(1);
      }
    }
    for (const key of aboutMessage) {
      await expect(page.getByText(about[key], { exact: true })).toHaveCount(1);
    }
    await expect(page.getByText(about.motto)).toBeVisible();
    await expect(page.getByText(about.translatedNote)).toHaveCount(locale === 'en' ? 0 : 1);

    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations).toEqual([]);

    await page.setViewportSize({ width: 320, height: 640 });
    const wider = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(wider).toBeLessThanOrEqual(0);
  });
}
