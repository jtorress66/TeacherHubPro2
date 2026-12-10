import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setTrialAiUsed } from './database.ts';
import { signUp } from './helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const left = (n: number) => t('dashboard.trialAiLeft', { left: n, total: 25 });

  test(`a free trial counts its 25 AI uses and stops the AI once they are spent (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const email = await signUp(page, locale);
    await expect(page.getByTestId('trial-ai-left')).toHaveText(left(25));

    // One worksheet spends one use.
    await page.getByRole('link', { name: t('nav.assistant'), exact: true }).click();
    const form = page.getByRole('form', { name: t('assistant.title') });
    await form.getByLabel(t('assistant.type')).selectOption('worksheet');
    await form.getByLabel(t('assistant.topic')).fill('Fractions');
    await form.getByRole('button', { name: t('assistant.submit') }).click();
    await expect(page).toHaveURL(/\/assistant\/[^/]+$/, { timeout: 30_000 });
    // The result itself says how many are left, so teachers see it as they use them.
    await expect(page.getByTestId('trial-ai-notice')).toHaveText(
      `${left(24)} · ${t('billing.trialAiNote')}`,
    );
    await page.goto(`/${locale}/app`);
    await expect(page.getByTestId('trial-ai-left')).toHaveText(left(24));

    // Once all 25 are spent, the AI explains why it stopped; Billing shows the count.
    await setTrialAiUsed(email, 25);
    await page.getByRole('link', { name: t('nav.assistant'), exact: true }).click();
    await form.getByLabel(t('assistant.topic')).fill('Decimals');
    await form.getByRole('button', { name: t('assistant.submit') }).click();
    await expect(page.getByText(t('errors.trial_ai_used_up'))).toBeVisible();
    const notice = page.getByTestId('trial-ai-notice');
    await expect(notice).toContainText(left(0));
    await notice.getByRole('link', { name: t('dashboard.seePlans') }).click();
    await expect(page).toHaveURL(/\/app\/billing$/);
    await expect(page.getByTestId('trial-ai-left')).toHaveText(left(0));
    await expect(page.getByText(t('billing.trialAiNote'))).toBeVisible();
  });
}
