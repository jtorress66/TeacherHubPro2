import { expect, type Page } from '@playwright/test';
import { createTranslator, type Locale, type Translate } from '@thp/i18n';

/** A made-up week of lunches in the page's language; Monday's has allergy notes. */
export const lunchWeek = (t: Translate): readonly (readonly [string, string])[] => [
  [t('lunchMenu.sample1'), ''],
  [t('lunchMenu.sample2'), t('lunchMenu.sampleAllergy')],
  [t('lunchMenu.sample3'), ''],
  [t('lunchMenu.sample4'), t('lunchMenu.sampleAllergy')],
  [t('lunchMenu.sample5'), t('lunchMenu.sampleAllergy')],
];

/** Types Monday to Friday's lunches on the Lunch menu page (`week` is any day of the week). */
export async function fillLunchWeek(
  page: Page,
  locale: Locale,
  days: readonly (readonly [string, string])[],
  week?: string,
): Promise<void> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/lunch-menu${week === undefined ? '' : `?week=${week}`}`);
  const form = page.getByRole('form', { name: t('lunchMenu.save') });
  for (const [index, [menu, notes]] of days.entries()) {
    await form.locator(`#menu-${String(index)}`).fill(menu);
    await form.locator(`#allergyNotes-${String(index)}`).fill(notes);
  }
  await form.getByRole('button', { name: t('lunchMenu.save') }).click();
  await expect(form.getByRole('status')).toHaveText(t('lunchMenu.saved'));
}
