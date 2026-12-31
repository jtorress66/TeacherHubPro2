import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createTranslator, locales } from '@thp/i18n';
import { morningText } from '../src/server/morning-text.ts';

for (const locale of ['en', 'es'] as const) {
  const t = createTranslator(locale);
  const text = morningText(locale);

  test(`the day starts in the Command Center: from the home page to the first bell (${locale})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}`);
    const start = page.getByRole('region', { name: t('morning.headline') });
    await expect(start.getByRole('img')).toBeVisible();
    await start.getByRole('link', { name: t('morning.homeLink') }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/features/command-center#morning$`, 'u'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('morning.headline'));
    await expect(page.locator('.m-intro')).toContainText(
      t('marketing.features.command-center.title'),
    );

    const morning = page.getByRole('region', { name: t('morning.title') });
    const next = async (index: number) => {
      await morning.getByRole('button', { name: text.next[index] ?? '' }).click();
      await expect(
        morning.getByRole('tab', { name: text.steps[index + 1]?.title ?? '' }),
      ).toHaveAttribute('aria-selected', 'true');
    };
    await expect(morning.getByRole('tabpanel')).toContainText(text.today);
    await next(0);
    await expect(morning.getByRole('tabpanel')).toContainText(text.overdue);
    await next(1);
    // The student's name leads to their page, as it does in the app.
    await morning.getByRole('button', { name: `${text.open}: Mateo R.` }).click();
    await expect(morning.getByRole('tabpanel')).toContainText(text.note);
    await next(3);
    await expect(morning.getByRole('tabpanel')).toContainText(text.prepReady);
    await next(4);
    await expect(morning.getByTestId('morning-attendance')).toHaveText('0 / 3');
    await morning.getByRole('button', { name: text.takeAttendance }).click();
    await expect(morning.getByTestId('morning-attendance')).toHaveText('1 / 3');
    await expect(morning.getByRole('status')).toContainText(text.done);
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations,
    ).toEqual([]);

    await morning.getByRole('button', { name: text.again }).click();
    // The steps also answer to the keyboard.
    const first = morning.getByRole('tab', { name: text.steps[0]?.title ?? '' });
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await first.focus();
    await page.keyboard.press('ArrowDown');
    await expect(morning.getByRole('tab', { name: text.steps[1]?.title ?? '' })).toBeFocused();
  });
}

test('every step of the morning fits a small phone in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const locale of locales) {
    await page.goto(`/${locale}/features/command-center`);
    for (const { id, title } of morningText(locale).steps) {
      await page.getByRole('tab', { name: title }).click();
      await expect(page.getByTestId(`morning-${id}`)).toBeVisible();
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(over, `${locale} ${id}`).toBeLessThanOrEqual(0);
    }
  }
});
