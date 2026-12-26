import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { signUp, uniqueEmail } from './helpers.ts';

// Buttons fade to their new color after a click; the contrast checks need them settled.
test.use({ reducedMotion: 'reduce' });

// The Puerto Rico Department of Education's words for 4.LS.1.1a and 4.LS.1.1c.
const react =
  'React to or answer the 5W and 1H questions in formal and informal discussions using a physical or verbal response.';
const listen =
  'Listen attentively and express appropriate reasoning using personal experience and some textual evidence.';
const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // Asked for by the owner: choosing codes fills in Expectations with their words, not the codes.
  test(`the chosen codes fill in the week’s expectations (${locale})`, async ({ page }) => {
    test.setTimeout(120_000);
    await signUp(page, locale, uniqueEmail('expect'));
    await page.goto(`/${locale}/app/plans/new?kind=weekly&start=2026-11-02`);
    const expectations = page.getByLabel(t('planner.expectations'), { exact: true });
    const speaking = page.getByLabel(t('planner.domain_listening_speaking'), { exact: true });
    const choose = async (code: string, on: boolean) => {
      await page
        .getByRole('button', {
          name: `${t('planner.prChoose')}: ${t('planner.domain_listening_speaking')}`,
          exact: true,
        })
        .click();
      const dialog = page.getByRole('dialog');
      const box = dialog.getByRole('checkbox', { name: new RegExp(`^${code} `, 'u') });
      await box.setChecked(on);
      await dialog.getByRole('button', { name: t('planner.prAdd') }).click();
    };

    await test.step('choosing codes writes what they say, and opens the box to show it', async () => {
      await expect(expectations).toBeHidden();
      await page.getByLabel(t('planner.standardsList'), { exact: true }).selectOption('pr');
      await page.getByLabel(t('planner.listSubject'), { exact: true }).selectOption('english');
      await page.getByLabel(t('planner.listGrade'), { exact: true }).selectOption('4');
      await choose('4.LS.1.1c', true);
      await expect(expectations).toBeVisible();
      await expect(expectations).toHaveValue(listen);
      await choose('4.LS.1.1a', true);
      await expect(speaking).toHaveValue('4.LS.1.1a, 4.LS.1.1c');
      await expect(expectations).toHaveValue(`${react}\n${listen}`);
      expect(await axe(page)).toEqual([]);
    });

    await test.step('the teacher’s own words stay when a code is taken away', async () => {
      await expectations.fill(`${react}\n${listen}\nRead every day.`);
      await choose('4.LS.1.1c', false);
      await expect(expectations).toHaveValue(`${react}\nRead every day.`);
    });

    await test.step('a saved plan opens unchanged and stays in step with its codes', async () => {
      await page.getByRole('button', { name: t('planner.save') }).click();
      await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/u);
      await page.reload();
      await expect(expectations).toHaveValue(`${react}\nRead every day.`);
      await speaking.fill('4.LS.1.1c');
      await expect(expectations).toHaveValue(`Read every day.\n${listen}`);
    });
  });
}
