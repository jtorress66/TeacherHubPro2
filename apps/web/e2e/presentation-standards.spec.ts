import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, openFold, openFromMenu, signUp, uniqueEmail } from './helpers.ts';

// Buttons fade to their new color after a click; the contrast checks need them settled.
test.use({ reducedMotion: 'reduce' });

const fractions = 'CCSS.Math.Content.4.NF.A.1';
const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // Curriculum map, part C: a teacher chooses a presentation's classes and standards, and they
  // count as planned on the class's map.
  test(`a presentation’s standards count on the curriculum map (${locale})`, async ({ page }) => {
    test.setTimeout(240_000);
    await signUp(page, locale, uniqueEmail('deck'));
    const form = page.getByRole('form', { name: t('presentations.standardsForm') });
    const save = form.getByRole('button', { name: t('presentations.standardsSave') });
    const classBox = form.getByRole('checkbox', { name: 'Historia 6', exact: true });
    const box = form.getByLabel(t('presentations.standardsBox'), { exact: true });
    let deck = '';

    await test.step('without a class, the page says to create one first', async () => {
      await openFromMenu(page, locale, t('nav.presentations'));
      const create = page.getByRole('form', { name: t('presentations.newBlank') });
      await create.getByLabel(t('presentations.name')).fill('Fracciones');
      await create.getByRole('button', { name: t('presentations.create') }).click();
      await openFold(page, t('presentations.standardsNone'));
      await expect(page.getByText(t('presentations.standardsNoClass'))).toBeVisible();
      deck = page.url();
    });

    const classPath = await classWithStudents(page, locale);

    await test.step('nothing is chosen for the teacher; a wrong code is explained', async () => {
      await page.goto(deck);
      await openFold(page, t('presentations.standardsNone'));
      await expect(classBox).not.toBeChecked();
      await expect(box).toHaveValue('');
      await classBox.check();
      await box.fill('X'.repeat(41));
      await save.click();
      await expect(box).toHaveAttribute('aria-invalid', 'true');
      await expect(classBox).toBeChecked();
      expect(await axe(page)).toEqual([]);
    });

    await test.step('codes come from the list, and slides being edited are kept', async () => {
      const editor = page.getByRole('form', { name: t('presentations.edit') });
      await editor.getByLabel(t('presentations.slideTitle'), { exact: true }).fill('Mitades');
      await box.fill('');
      await form.getByLabel(t('planner.standardsList')).selectOption('cc');
      await form.getByLabel(t('planner.listSubject')).selectOption('math');
      await form.getByLabel(t('planner.listGrade'), { exact: true }).selectOption('4');
      await form.getByRole('button', { name: t('planner.prChoose') }).click();
      const dialog = page.getByRole('dialog');
      await dialog.getByRole('checkbox', { name: new RegExp(`^${fractions} `, 'u') }).check();
      await dialog.getByRole('button', { name: t('planner.prAdd') }).click();
      await expect(box).toHaveValue(fractions);
      await save.click();
      await expect(form.getByRole('link', { name: 'Historia 6', exact: true })).toBeVisible();
      await expect(page.getByText(t('presentations.standardsCount', { count: 1 }))).toBeVisible();
      await expect(editor.getByLabel(t('presentations.slideTitle'), { exact: true })).toHaveValue(
        'Mitades',
      );
      expect(await axe(page)).toEqual([]);
      await editor.getByRole('button', { name: t('presentations.save') }).click();
      await expect(
        editor.getByRole('status').filter({ hasText: t('presentations.saved') }),
      ).toBeVisible();
      await page.reload();
      await openFold(page, t('presentations.standardsCount', { count: 1 }));
      await expect(classBox).toBeChecked();
      await expect(box).toHaveValue(fractions);
    });

    await test.step('the class’s map shows it as planned, never as taught', async () => {
      await form.getByRole('link', { name: 'Historia 6', exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${classPath}/curriculum-map$`, 'u'));
      const follow = page.getByRole('form', { name: t('standards.mapChoose') });
      await follow.getByLabel(t('standards.subject'), { exact: true }).selectOption('math');
      await follow.getByLabel(t('standards.grade'), { exact: true }).selectOption('4');
      await follow.getByRole('button', { name: t('standards.mapOpenButton') }).click();
      const row = page.getByTestId('map-row').filter({
        has: page.getByText(fractions, { exact: true }),
      });
      await expect(row.locator('.map-planned.is-done')).toContainText(
        t('standards.mapPresentations', { count: 1 }),
      );
      await expect(row.locator('.map-taught.is-done')).toHaveCount(0);
      await page.goto(`${classPath}/standards`);
      await expect(page.getByTestId('coverage-row').filter({ hasText: fractions })).toContainText(
        t('standards.mapPresentations', { count: 1 }),
      );
    });

    await test.step('without a class it says why it does not count, and it fits a phone', async () => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(deck);
      await openFold(page, t('presentations.standardsCount', { count: 1 }));
      await classBox.uncheck();
      await save.click();
      await expect(page.getByText(t('presentations.standardsNeedClass'))).toBeVisible();
      const wider = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(wider).toBeLessThanOrEqual(0);
      await page.goto(`${classPath}/standards`);
      await expect(page.getByTestId('coverage-row')).toHaveCount(0);
      await expect(page.getByTestId('next-step')).toBeVisible();
    });
  });
}
