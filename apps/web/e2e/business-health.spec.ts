import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { resetSuperAdmins } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** Signs up a new teacher and makes them the super admin. */
async function superAdmin(page: Page, locale: Locale): Promise<void> {
  const t = createTranslator(locale);
  await resetSuperAdmins();
  const email = await signUp(page, locale, uniqueEmail('root'));
  await page.goto(`/${locale}/setup`);
  const setup = page.getByRole('form', { name: t('passwords.setupTitle') });
  await setup.getByLabel(t('auth.email')).fill(email);
  await setup.getByLabel(t('passwords.setupKey')).fill('e2e-super-admin-setup-key');
  await setup.getByRole('button', { name: t('passwords.setupButton') }).click();
  await expect(page.getByRole('status')).toContainText(email);
}

for (const locale of ['en', 'es'] as const) {
  const t = createTranslator(locale);

  test(`business health: weeks, monthly income, sign-ups by channel and fixed costs (${locale})`, async ({
    browser,
    page,
  }) => {
    test.setTimeout(180_000);
    // A teacher who came from a LinkedIn post signs up.
    const visitor = await browser.newContext();
    const arriving = await visitor.newPage();
    await arriving.goto(`/${locale}?utm_source=linkedin`);
    await signUp(arriving, locale, uniqueEmail('linkedin'));
    await visitor.close();

    await superAdmin(page, locale);
    const path = `/${locale}/app/super-admin/health`;
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('health.title'));

    // "Refresh now": the worker reads the (sample) sources within a minute.
    await page.getByRole('button', { name: t('health.refresh') }).click();
    await expect(page.getByRole('status')).toHaveText(t('health.refreshStarted'));
    await expect(async () => {
      await page.reload();
      await expect(page.getByTestId('health-weeks')).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 120_000, intervals: [5000] });
    await expect(page.getByTestId('health-weeks')).toContainText(t('health.thisWeek'));
    const sources = page.getByTestId('health-sources');
    await expect(sources).toContainText(t('health.source_income'));
    await expect(sources.locator('.badge').first()).toHaveText(
      new RegExp(`${t('health.status_sample')}|${t('health.status_live')}`, 'u'),
    );
    await expect(page.getByTestId('health-recurring')).toBeVisible();

    // Sign-ups by how they found the website.
    const channels = page.getByTestId('health-channels');
    await expect(
      channels.getByRole('row', { name: new RegExp(t('marketing.leads.channel_linkedin'), 'u') }),
    ).toBeVisible();
    expect(await axe(page)).toEqual([]);

    // A fixed monthly cost: a wrong amount is refused, a right one is listed, then removed.
    const name = `Render ${String(Date.now())}`;
    const add = page.getByRole('form', { name: t('health.fixedAdd') });
    await add.getByLabel(t('health.fixedName')).fill(name);
    await add.getByLabel(t('health.fixedAmount')).fill('lots');
    await add.getByRole('button', { name: t('health.fixedAdd') }).click();
    await expect(page.locator('#fixed-costs').getByRole('alert')).toHaveText(
      t('errors.invalid_format'),
    );
    await add.getByLabel(t('health.fixedName')).fill(name);
    await add.getByLabel(t('health.fixedAmount')).fill('52');
    await add.getByRole('button', { name: t('health.fixedAdd') }).click();
    await expect(page.getByTestId('fixed-costs')).toContainText(name);
    await page.getByRole('button', { name: t('health.fixedRemove', { name }) }).click();
    await expect(page.getByText(name)).toHaveCount(0);
  });
}
