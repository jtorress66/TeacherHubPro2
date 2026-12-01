import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp } from './helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`the family portal shows the school's logo, name and class at the top (${locale})`, async ({
    page,
    browser,
  }) => {
    await signUp(page, locale);
    const classPath = await classWithStudents(page, locale);
    await page.goto(`/${locale}/app/settings`);
    await page.getByLabel(t('settings.logoFile')).setInputFiles({
      name: 'logo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
        'base64',
      ),
    });
    await page.getByRole('button', { name: t('settings.uploadLogo') }).click();
    await expect(page.getByRole('status')).toHaveText(t('settings.logoSaved'));
    const schoolName = ((await page.getByTestId('school-name').first().textContent()) ?? '').trim();

    await page.goto(`${classPath}/portal-links`);
    await page
      .getByRole('button', { name: t('portalLinks.showLink') })
      .first()
      .click();
    const url = (await page.getByTestId('portal-link').first().getAttribute('href')) ?? '';
    const parent = await (await browser.newContext()).newPage();
    await parent.goto(url);

    const header = parent.locator('.portal-school');
    await expect(header).toContainText(schoolName);
    await expect(header).toContainText('Historia 6');
    const logo = parent.getByTestId('portal-school-logo');
    await expect(logo).toBeVisible();
    expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await parent.context().close();
  });
}
