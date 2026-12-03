import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { clearBusinessBriefs, makeSuperAdmin } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

// The worker checks for the brief once a minute, so a requested brief can take that long.
const briefWaitMs = 100_000;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a super admin asks for today's brief and reads it, with the AI budget shown (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await clearBusinessBriefs();
    await makeSuperAdmin(await signUp(page, locale, uniqueEmail('owner')));

    await page.goto(`/${locale}/app/super-admin`);
    await page.getByRole('link', { name: t('businessAssistant.nav') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('businessAssistant.title'));
    await expect(page.getByTestId('ai-spend')).toContainText('$');
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations,
    ).toEqual([]);

    // After 7:00 Puerto Rico time the worker may already be writing it; otherwise ask for it.
    const ask = page.getByRole('button', { name: t('businessAssistant.writeNow') });
    if (await ask.isVisible()) {
      await ask.click();
      // The page refreshes at once: the button gives way to today's brief, marked as asked for.
      await expect(ask).toBeHidden();
    }

    // The worker writes it with the stand-in AI; the page shows it once it is ready.
    await expect(async () => {
      await page.reload();
      await expect(page.getByText(/Local brief/)).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: briefWaitMs, intervals: [5000] });
    const today = page.getByRole('region', { name: new RegExp(t('businessAssistant.today')) });
    await expect(
      today.getByRole('heading', { name: t('businessAssistant.actions') }),
    ).toBeVisible();
    await today
      .getByRole('link', {
        name: t('businessAssistant.open', { page: t('businessAssistant.target_leads') }),
      })
      .click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/app/super-admin/leads$`));
  });

  test(`a teacher cannot open the business assistant (${locale})`, async ({ page }) => {
    await signUp(page, locale, uniqueEmail('teacher'));
    const response = await page.goto(`/${locale}/app/super-admin/assistant`);
    expect(response?.status()).toBe(404);
  });
}
