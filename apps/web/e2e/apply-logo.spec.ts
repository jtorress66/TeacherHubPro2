import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { fillApplication, openApplications } from './admission-helpers.ts';
import { signUp } from './helpers.ts';

const onePixelPng =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

/** The logo with the school's name beside it, on one line, like a letterhead. */
async function expectLogo(page: Page, school: string): Promise<void> {
  const logo = page.getByTestId('application-school-logo');
  const name = page.getByTestId('application-school');
  await expect(logo).toBeVisible();
  await expect(name).toHaveText(school);
  // Decorative: the school's name is right beside it.
  await expect(logo).toHaveAttribute('alt', '');
  expect(await logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const logoBox = await logo.boundingBox();
  const nameBox = await name.boundingBox();
  if (logoBox === null || nameBox === null) throw new Error('the header is not shown');
  expect(nameBox.x).toBeGreaterThan(logoBox.x + logoBox.width - 1);
  const nameMiddle = nameBox.y + nameBox.height / 2;
  expect(nameMiddle).toBeGreaterThan(logoBox.y);
  expect(nameMiddle).toBeLessThan(logoBox.y + logoBox.height);
  const lineHeight = await name.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
  expect(nameBox.height).toBeLessThan(lineHeight * 1.5);
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`the online application shows the school's logo (${locale})`, async ({ page, browser }) => {
    test.setTimeout(180_000);
    await signUp(page, locale);
    const link = await openApplications(page, locale);

    // Without a logo, the form shows none.
    const family = await (await browser.newContext()).newPage();
    await family.goto(link);
    await expect(family.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(family.getByTestId('application-school-logo')).toHaveCount(0);
    await expect(family.getByTestId('application-school')).toBeVisible();

    await page.goto(`/${locale}/app/settings`);
    await page.getByLabel(t('settings.logoFile')).setInputFiles({
      name: 'logo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(onePixelPng, 'base64'),
    });
    await page.getByRole('button', { name: t('settings.uploadLogo') }).click();
    await expect(page.getByRole('status')).toHaveText(t('settings.logoSaved'));
    const school = ((await page.getByTestId('school-name').first().textContent()) ?? '').trim();

    // The form and the "sent" page show the logo, named after the school.
    await family.goto(link);
    await expectLogo(family, school);
    const id = randomUUID().slice(0, 6);
    await fillApplication(family, locale, link, {
      guardianFirst: 'María',
      guardianLast: `Rivera ${id}`,
      email: `maria+${id}@example.com`,
      street: 'Calle Luna 12',
      city: 'San Juan',
      region: 'PR',
      postalCode: '00901',
      country: 'Puerto Rico',
      childFirst: 'Luna',
      childLast: `Rivera ${id}`,
      staffNote: '',
    });
    await expectLogo(family, school);

    // A wrong link shows no logo.
    const wrong = await family.request.get(`/api/school-logo/apply/not-a-real-code-123456`);
    expect(wrong.status()).toBe(404);
    await family.context().close();
  });
}
