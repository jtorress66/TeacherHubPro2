import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { appPath, nameSchool, password, skipTour, uniqueEmail } from './helpers.ts';

async function createAccount(page: Page, locale: Locale): Promise<void> {
  const t = createTranslator(locale);
  await skipTour(page);
  await page.goto(`/${locale}/signup`);
  await page.getByLabel(t('auth.name'), { exact: true }).fill('Ana López');
  await page.getByLabel(t('auth.email'), { exact: true }).fill(uniqueEmail());
  await page.getByLabel(t('auth.password'), { exact: true }).fill(password);
  await page.getByLabel(t('auth.adultConfirm')).check();
  await page.getByRole('button', { name: t('auth.createAccount') }).click();
  await expect(page).toHaveURL(new RegExp(`/${locale}/name-school$`));
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a new school is named first, never "My School", and a taken name gets the town (${locale})`, async ({
    page,
    browser,
  }) => {
    const taken = `Colegio San José ${randomUUID().slice(0, 6)}`;
    const first = await (await browser.newContext()).newPage();
    await createAccount(first, locale);
    await nameSchool(first, locale, taken);

    await createAccount(page, locale);
    // The app stays closed until the school has a name.
    await page.goto(`/${locale}/app/classes`);
    await expect(page).toHaveURL(new RegExp(`/${locale}/name-school$`));
    const form = page.getByRole('form', { name: t('nameSchool.title') });
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations,
    ).toEqual([]);

    await form.getByLabel(t('nameSchool.name')).fill(t('defaults.schoolName'));
    await form.getByRole('button', { name: t('nameSchool.save') }).click();
    await expect(form.getByText(t('errors.placeholder'))).toBeVisible();

    await form.getByLabel(t('nameSchool.name')).fill(taken.toUpperCase());
    await form.getByRole('button', { name: t('nameSchool.save') }).click();
    await expect(form.getByText(t('errors.taken'))).toBeVisible();
    await form.getByLabel(t('nameSchool.town')).fill('Ponce');
    await form.getByRole('button', { name: t('nameSchool.save') }).click();

    await expect(page).toHaveURL(appPath(locale));
    await expect(page.getByTestId('school-name')).toHaveText(`${taken.toUpperCase()} (Ponce)`);
  });
}
