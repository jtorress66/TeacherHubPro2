import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createTranslator, locales } from '@thp/i18n';
import { planDifferences, sharedFeatures } from '../src/server/pricing-guide.ts';

/** Numbers as a person reads them: no thousands separators, currency or special spaces. */
const digits = (text: string) => text.replace(/[^\d]/gu, '');

for (const locale of ['en', 'es'] as const) {
  const t = createTranslator(locale);

  test(`a teacher compares the plans and sees what a year costs (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}/pricing`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t('marketing.pricingPage.title'),
    );

    const calculator = page.getByRole('region', { name: t('pricingGuide.costTitle') });
    const amounts = calculator.getByTestId('plan-cost').getByRole('definition');
    const shown = async () => (await amounts.allTextContents()).map(digits);
    const teachers = calculator.getByLabel(t('pricingGuide.costTeachers'));
    // It opens with an example: 25 teachers on the School plan.
    await expect(calculator).toContainText(t('plans.school'));
    expect(await shown()).toEqual(['180000']);
    await teachers.fill('100');
    await expect.poll(shown).toEqual(['480000']);
    // Too few for a school: an Individual plan each, with both ways to pay.
    await teachers.fill('3');
    await expect.poll(shown).toEqual(['23700', '35964']);
    await expect(calculator).toContainText(t('pricingGuide.costFew', { min: 10 }));
    await calculator.getByRole('button', { name: '1', exact: true }).click();
    await expect.poll(shown).toEqual(['7900', '11988']);
    await teachers.fill('');
    await expect(calculator).toContainText(t('pricingGuide.costMissing'));

    const table = page.getByRole('table', { name: t('pricingGuide.compareTitle') });
    for (const { title, cells } of planDifferences(locale)) {
      const row = table
        .getByRole('row')
        .filter({ has: page.getByRole('rowheader', { name: title, exact: true }) });
      for (const [i, text] of cells.entries()) {
        await expect(row.getByRole('cell').nth(i)).toContainText(text);
      }
    }
    for (const feature of sharedFeatures(locale)) {
      const row = table
        .getByRole('row')
        .filter({ has: page.getByRole('rowheader', { name: feature, exact: true }) });
      await expect(row.getByRole('cell', { name: t('pricingGuide.included') })).toHaveCount(3);
    }
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations,
    ).toEqual([]);

    await page.getByTestId('plan-individual_yearly').getByRole('link').click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/signup`, 'u'));
  });
}

test('the Pricing page fits a small phone in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const locale of locales) {
    const t = createTranslator(locale);
    await page.goto(`/${locale}/pricing`);
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(over, locale).toBeLessThanOrEqual(0);
    // The stacked rows are still a table for a screen reader: the hidden heading row is left out.
    await expect(
      page.getByRole('table', { name: t('pricingGuide.compareTitle') }).getByRole('row'),
    ).toHaveCount(14);
  }
});
