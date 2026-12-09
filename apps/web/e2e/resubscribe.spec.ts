import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { cancelPlanOf } from './database.ts';
import { signUp } from './helpers.ts';

async function buyMonthly(page: Page, locale: Locale) {
  const t = createTranslator(locale);
  const plan = t('plans.individual_monthly');
  await page.goto(`/${locale}/app/billing`);
  const form = page.getByRole('form', { name: plan });
  await form.getByRole('button', { name: t('billing.choose', { plan }) }).click();
  await expect(page.getByText(t('checkout.testMode'))).toBeVisible();
  await page.getByRole('button', { name: /9[.,]99/u }).click();
  await expect(page.getByRole('status')).toHaveText(t('billing.checkoutSuccess'));
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a paying teacher manages billing, and a canceled plan can be bought again (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const email = await signUp(page, locale);
    await buyMonthly(page, locale);

    // The payer opens the payment provider's billing page (here, the test stand-in).
    const manage = page.getByRole('form', { name: t('billing.manage') });
    await expect(manage).toContainText(t('billing.manageHint'));
    await manage.getByRole('button', { name: t('billing.manage') }).click();
    await expect(page).toHaveURL(/[?&]portal=local/u);

    // Once the plan is canceled, the school is closed until it chooses a plan again.
    await cancelPlanOf(email);
    await page.goto(`/${locale}/app/classes`);
    await expect(page).toHaveURL(new RegExp(`/${locale}/app/billing$`));
    await expect(page.getByText(t('billing.planCanceled'))).toBeVisible();
    await expect(page.getByTestId('current-plan')).toHaveCount(0);

    await buyMonthly(page, locale);
    await page.goto(`/${locale}/app`);
    await expect(page).toHaveURL(new RegExp(`/${locale}/app$`));
    await expect(page.getByTestId('plan-badge')).toHaveText(t('plans.individual_monthly'));
  });
}
