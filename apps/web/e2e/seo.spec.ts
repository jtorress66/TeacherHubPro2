import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { clearSeoReports, clearSiteAudits, makeSuperAdmin } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

// The worker picks up a refresh within a minute or so.
const collectWaitMs = 100_000;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a super admin refreshes the search numbers and reads Google's and Bing's, marked as sample (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await clearSeoReports();
    await makeSuperAdmin(await signUp(page, locale, uniqueEmail('owner')));

    await page.goto(`/${locale}/app/super-admin`);
    await page.getByRole('link', { name: t('seo.nav') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('seo.title'));

    // After 6:00 Puerto Rico time the worker may already have collected them; ask again anyway.
    const refresh = page.getByRole('button', { name: t('seo.refresh') });
    if (await refresh.isVisible()) await refresh.click();

    // Without keys the worker uses sample numbers, and the page says so.
    const google = page.getByRole('article', { name: /Google/ });
    const bing = page.getByRole('article', { name: /Bing/ });
    await expect(async () => {
      await page.reload();
      await expect(google.getByRole('table', { name: t('seo.queries') })).toBeVisible({
        timeout: 1000,
      });
      await expect(bing.getByRole('table', { name: t('seo.queries') })).toBeVisible({
        timeout: 1000,
      });
    }).toPass({ timeout: collectWaitMs, intervals: [5000] });

    await expect(google.getByRole('heading', { level: 2 })).toContainText(t('seo.sample'));
    await expect(bing.getByRole('heading', { level: 2 })).toContainText(t('seo.sample'));
    await expect(google.getByText(t('seo.sampleNote'))).toBeVisible();
    await expect(
      google
        .getByRole('table', { name: t('seo.queries') })
        .getByRole('rowheader')
        .first(),
    ).toHaveText('teacherhubpro');
    await expect(
      google
        .getByRole('table', { name: t('seo.almost') })
        .getByRole('rowheader')
        .first(),
    ).toHaveText('free printable worksheets');
    await expect(
      bing
        .getByRole('table', { name: t('seo.pages') })
        .getByRole('rowheader')
        .first(),
    ).toHaveText('https://teacherhubpro.com/en');
    await expect(bing.getByText(t('seo.noPositions'))).toBeVisible();
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations,
    ).toEqual([]);
  });

  test(`a super admin runs the site audit and reads its problems and phone speeds, marked as sample (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await clearSiteAudits();
    await makeSuperAdmin(await signUp(page, locale, uniqueEmail('owner')));
    await page.goto(`/${locale}/app/super-admin/seo`);

    // After 5:00 Puerto Rico time the worker may already have started one; ask anyway.
    const audit = page.getByRole('article', { name: t('seo.audit.title') });
    const run = audit.getByRole('button', { name: t('seo.audit.run') });
    if (await run.isVisible()) {
      await run.click();
      await expect(audit.getByRole('status').first()).toBeVisible();
    }

    // Without the live site the worker audits the made-up one, and the page says so.
    // Tests running alongside (snippet fixes, social posts) add a "title too short" row to
    // today's audit, so the list can show that row before the worker's audit lands: reload
    // until the worker's problems are there.
    const problems = audit.getByRole('list', { name: t('seo.audit.problems') });
    const errorPage = problems
      .getByRole('listitem')
      .filter({ hasText: t('seo.issues.error_status') });
    await expect(async () => {
      await page.reload();
      await expect(errorPage).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: collectWaitMs, intervals: [2000] });
    await expect(audit.getByRole('heading', { level: 2 })).toContainText(t('seo.sample'));
    await expect(audit.getByText(t('seo.audit.sampleNote'))).toBeVisible();
    await expect(errorPage).toContainText(t('seo.fixes.error_status'));
    await errorPage.getByText(t('seo.issues.error_status')).click();
    await expect(errorPage.getByRole('link', { name: /\/en\/old-page$/u })).toBeVisible();
    await expect(problems).toContainText(t('seo.issues.no_h1'));

    const speed = audit.getByRole('table', { name: t('seo.audit.speedTitle') });
    await expect(speed.getByRole('row')).toHaveCount(6);
    await expect(speed.getByRole('rowheader').first()).toHaveText('https://teacherhubpro.com/en');
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations,
    ).toEqual([]);
  });

  test(`a teacher cannot open the SEO page (${locale})`, async ({ page }) => {
    await signUp(page, locale, uniqueEmail('teacher'));
    const response = await page.goto(`/${locale}/app/super-admin/seo`);
    expect(response?.status()).toBe(404);
  });
}
