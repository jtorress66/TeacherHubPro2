import { expect, test, type Browser } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { resetSuperAdmins } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

/** A teacher who arrives on `path` (optionally with Global Privacy Control) and signs up. */
async function arriveAndSignUp(
  browser: Browser,
  locale: Locale,
  path: string,
  privacySignal = false,
): Promise<string> {
  const context = await browser.newContext(
    privacySignal ? { extraHTTPHeaders: { 'Sec-GPC': '1' } } : {},
  );
  const page = await context.newPage();
  await page.goto(path);
  const email = await signUp(page, locale, uniqueEmail('arrival'));
  await context.close();
  return email;
}

for (const locale of ['en', 'es'] as const) {
  const t = createTranslator(locale);

  test(`the Leads page shows how each sign-up first found the website (${locale})`, async ({
    browser,
    page,
  }) => {
    test.setTimeout(120_000);
    const tagged = await arriveAndSignUp(
      browser,
      locale,
      `/${locale}/pricing?utm_source=linkedin&utm_campaign=launch-e2e`,
    );
    const private_ = await arriveAndSignUp(browser, locale, `/${locale}?utm_source=linkedin`, true);

    await resetSuperAdmins();
    const rootEmail = await signUp(page, locale, uniqueEmail('root'));
    await page.goto(`/${locale}/setup`);
    const setup = page.getByRole('form', { name: t('passwords.setupTitle') });
    await setup.getByLabel(t('auth.email')).fill(rootEmail);
    await setup.getByLabel(t('passwords.setupKey')).fill('e2e-super-admin-setup-key');
    await setup.getByRole('button', { name: t('passwords.setupButton') }).click();
    await expect(page.getByRole('status')).toContainText(rootEmail);

    await page.goto(`/${locale}/app/super-admin/leads?q=${encodeURIComponent(tagged)}`);
    await expect(page.getByTestId('lead-arrival')).toHaveText(
      [
        t('marketing.leads.foundVia', { channel: t('marketing.leads.channel_linkedin') }),
        t('marketing.leads.arrivalCampaign', { name: 'launch-e2e' }),
        t('marketing.leads.arrivalPage', { page: `/${locale}/pricing` }),
      ].join(' · '),
    );

    // A browser that asks not to be tracked keeps nothing.
    await page.goto(`/${locale}/app/super-admin/leads?q=${encodeURIComponent(private_)}`);
    await expect(page.getByTestId('lead-arrival')).toHaveText(t('marketing.leads.foundUnknown'));
  });

  test(`the cookies page names the arrival cookie (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}/cookies`);
    await expect(page.getByText(/thp_arrival/u)).toBeVisible();
    await expect(page.getByRole('heading', { name: t('legal.cookies.s1Title') })).toBeVisible();
  });
}
