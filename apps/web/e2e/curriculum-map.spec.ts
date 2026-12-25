import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp, uniqueEmail } from './helpers.ts';

// Buttons fade to their new color after a click; the contrast checks need them settled.
test.use({ reducedMotion: 'reduce' });

const fractions = 'CCSS.Math.Content.4.NF.A.1';
const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // Step 4.5A gate: a teacher opens a class's curriculum map, sees the whole grade, marks what was
  // taught, and the school's leaders see it counted by class.
  test(`a class’s curriculum map, and the school’s (${locale})`, async ({ page }) => {
    test.setTimeout(240_000);
    await signUp(page, locale, uniqueEmail('map'));
    const classPath = await classWithStudents(page, locale);
    const form = page.getByRole('form', { name: t('standards.mapChoose') });
    const stat = (stage: string) => page.getByTestId(`map-${stage}`);
    const row = page.getByTestId('map-row').filter({
      has: page.getByText(fractions, { exact: true }),
    });

    await test.step('one planned week', async () => {
      await page.goto(`/${locale}/app/plans/new?kind=weekly&start=2026-11-02`);
      await page
        .getByLabel(t('planner.class'), { exact: true })
        .selectOption({ label: 'Historia 6' });
      await page.getByLabel(t('planner.standards'), { exact: true }).fill(fractions);
      await page.getByRole('button', { name: t('planner.save') }).click();
      await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/u);
    });

    await test.step('the teacher chooses what the class follows; nothing is guessed', async () => {
      await page.goto(classPath);
      await page.getByRole('link', { name: t('standards.mapTitle'), exact: true }).click();
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Historia 6');
      const subject = form.getByLabel(t('standards.subject'), { exact: true });
      await expect(subject).toHaveValue('');
      await subject.selectOption('art');
      await form.getByLabel(t('standards.grade'), { exact: true }).selectOption('4');
      await form.getByRole('button', { name: t('standards.mapOpenButton') }).click();
      await expect(form.getByText(t('standards.mapNoStandards'))).toBeVisible();
      expect(await axe(page)).toEqual([]);
      await form.getByLabel(t('standards.subject'), { exact: true }).selectOption('math');
      await form.getByRole('button', { name: t('standards.mapOpenButton') }).click();
      await expect(row).toBeVisible();
    });

    await test.step('planned is known; taught waits for the teacher', async () => {
      expect(await page.getByTestId('map-row').count()).toBeGreaterThan(20);
      await expect(stat('planned')).toContainText(/^[^\d]*1 /u);
      await expect(stat('taught')).toContainText(/^[^\d]*0 /u);
      await row
        .getByRole('button', { name: t('standards.mapMarkFor', { code: fractions }) })
        .click();
      const undo = row.getByRole('button', {
        name: t('standards.mapUndoFor', { code: fractions }),
      });
      await expect(undo).toBeVisible();
      await expect(stat('taught')).toContainText(/^[^\d]*1 /u);
      const filters = page.getByRole('navigation', { name: t('standards.coverageFilter') });
      await filters.getByRole('link', { name: t('standards.mapFilter_to_test') }).click();
      await expect(page.getByTestId('map-row')).toHaveCount(1);
      expect(await axe(page)).toEqual([]);
      await page.reload();
      await expect(undo).toBeVisible();
    });

    await test.step('the school sees classes counted, never students', async () => {
      await page.goto(`/${locale}/app/school`);
      await page.getByRole('link', { name: t('standards.mapTitle'), exact: true }).click();
      await expect(page).toHaveURL(/\/school\/curriculum-map$/u);
      const schoolRow = page.getByTestId('school-map-row').filter({
        has: page.getByText(fractions, { exact: true }),
      });
      await expect(schoolRow.getByText(t('standards.mapOf', { count: 1, total: 1 }))).toHaveCount(
        2,
      );
      await expect(page.locator('main')).not.toContainText('Zayas');
      expect(await axe(page)).toEqual([]);
    });

    await test.step('both maps fit a small phone', async () => {
      await page.setViewportSize({ width: 320, height: 640 });
      for (const path of [`${classPath}/curriculum-map`, `/${locale}/app/school/curriculum-map`]) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const wider = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(wider, path).toBeLessThanOrEqual(0);
      }
    });
  });
}
