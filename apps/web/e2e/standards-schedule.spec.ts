import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp, uniqueEmail } from './helpers.ts';

// Buttons fade to their new color after a click; the contrast checks need them settled.
test.use({ reducedMotion: 'reduce' });

const fractions = 'CCSS.Math.Content.4.NF.A.1';
const compare = 'CCSS.Math.Content.4.NF.A.2';
const before = 'CCSS.Math.Content.3.NF.A.1';
const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** A month from now, 1 to 12: the test holds on any day of the year. */
const monthFromNow = (months: number) => ((new Date().getUTCMonth() + months + 12) % 12) + 1;
const [yearStart, lastMonth, thisMonth] = [monthFromNow(-2), monthFromNow(-1), monthFromNow(0)];

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // Step 4.5B gate: the school sets its schedule, the class's map says what is behind, and where
  // the class struggles the teacher chooses which earlier standards to review.
  test(`the school’s schedule and earlier skills (${locale})`, async ({ page }) => {
    test.setTimeout(240_000);
    await signUp(page, locale, uniqueEmail('schedule'));
    const classPath = await classWithStudents(page, locale);
    const mapPath = `${classPath}/curriculum-map`;
    const row = (code: string) =>
      page.getByTestId('map-row').filter({
        has: page.locator('.map-about').getByText(code, { exact: true }),
      });

    await test.step('without a schedule the class’s map says so', async () => {
      await page.goto(mapPath);
      const form = page.getByRole('form', { name: t('standards.mapChoose') });
      await form.getByLabel(t('standards.subject'), { exact: true }).selectOption('math');
      await form.getByLabel(t('standards.grade'), { exact: true }).selectOption('4');
      await form.getByRole('button', { name: t('standards.mapOpenButton') }).click();
      await expect(page.getByText(t('standards.mapNoSchedule'))).toBeVisible();
      await expect(page.getByTestId('map-timing')).toHaveCount(0);
    });

    await test.step('the school chooses the months; when its year starts is never guessed', async () => {
      await page.goto(`/${locale}/app/school`);
      await page.getByRole('link', { name: t('standards.mapTitle'), exact: true }).click();
      await page.getByRole('link', { name: t('standards.scheduleOpen'), exact: true }).click();
      const form = page.getByRole('form', { name: t('standards.scheduleTitle') });
      const first = form.getByLabel(t('standards.scheduleFirstMonth'), { exact: true });
      await expect(first).toHaveValue('');
      const month = (code: string) =>
        form.getByLabel(t('standards.scheduleMonthFor', { code }), { exact: true });
      await month(fractions).selectOption(String(lastMonth));
      await month(compare).selectOption(String(thisMonth));
      await form.getByRole('button', { name: t('standards.scheduleSave') }).click();
      await expect(form.getByText(t('errors.required'))).toBeVisible();
      // What was chosen is still there.
      await expect(month(fractions)).toHaveValue(String(lastMonth));
      expect(await axe(page)).toEqual([]);
      await first.selectOption(String(yearStart));
      await form.getByRole('button', { name: t('standards.scheduleSave') }).click();
      await expect(page).toHaveURL(/saved=1$/u);
      await expect(page.getByRole('status')).toContainText(/ 2 /u);
      await expect(month(compare)).toHaveValue(String(thisMonth));
    });

    await test.step('both maps show what is behind', async () => {
      await page
        .getByRole('status')
        .getByRole('link', { name: t('standards.scheduleBackMap') })
        .click();
      const schoolRow = page.getByTestId('school-map-row').filter({
        has: page.getByText(fractions, { exact: true }),
      });
      await expect(schoolRow).toContainText(t('standards.mapBehindOf', { count: 1, total: 1 }));
      expect(await axe(page)).toEqual([]);
      await page.goto(mapPath);
      const timing = (code: string) => row(code).getByTestId('map-timing');
      await expect(timing(fractions)).toContainText(t('standards.mapTiming_behind'));
      await expect(timing(compare)).toContainText(t('standards.mapTiming_on_time'));
      await expect(page.getByText(t('standards.mapBehind', { count: 1 }))).toBeVisible();
      const filters = page.getByRole('navigation', { name: t('standards.coverageFilter') });
      await filters.getByRole('link', { name: t('standards.mapFilter_behind') }).click();
      await expect(page.getByTestId('map-row')).toHaveCount(1);
      await row(fractions)
        .getByRole('button', { name: t('standards.mapMarkFor', { code: fractions }) })
        .click();
      await expect(page.getByTestId('map-row')).toHaveCount(0);
      await page.goto(mapPath);
      await expect(timing(fractions)).toContainText(t('standards.mapTiming_caught_up'));
    });

    await test.step('a quiz the class did badly on', async () => {
      await page.goto(`${classPath}/gradebook`);
      await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
      const form = page.getByRole('form', { name: t('gradebook.newAssignment') });
      await form.getByLabel(t('gradebook.assignmentTitle')).fill('Fracciones');
      await form
        .getByLabel(t('gradebook.category'), { exact: true })
        .selectOption({ label: t('gradebook.standard_quiz') });
      await form.getByRole('button', { name: t('gradebook.createAssignment') }).click();
      await page.getByRole('link', { name: 'Fracciones', exact: true }).click();
      const section = page.getByRole('region', { name: t('standards.assignmentTitle') });
      await section.getByLabel(t('standards.assignmentCode')).fill(fractions);
      await section
        .getByRole('button', { name: t('standards.assignmentAdd'), exact: true })
        .click();
      await expect(section.getByRole('status')).toHaveText(t('standards.assignmentSaved'));
      const name = 'Zayas, Ana';
      await page.getByLabel(t('gradebook.scoreFor', { name })).fill('50');
      await page.getByLabel(t('gradebook.statusFor', { name })).selectOption('');
      await page.getByRole('button', { name: t('gradebook.saveGrades') }).click();
      await expect(page.getByText(t('gradebook.gradesSaved'))).toBeVisible();
    });

    await test.step('the teacher chooses the earlier standard that matters', async () => {
      await page.goto(mapPath);
      await expect(row(compare).locator('details')).toHaveCount(0);
      await row(fractions).locator('summary').click();
      expect(await axe(page)).toEqual([]);
      const names = { earlier: before, code: fractions };
      await row(fractions)
        .getByRole('button', { name: t('standards.earlierChooseFor', names) })
        .click();
      await expect(row(fractions).getByText(t('standards.earlierChosen'))).toBeVisible();
      await page.reload();
      await row(fractions)
        .getByRole('link', { name: t('standards.earlierPlanFor', { earlier: before }) })
        .click();
      const assistant = page.getByRole('form', { name: t('assistant.title') });
      await expect(assistant.getByLabel(t('assistant.type'))).toHaveValue('lesson_plan');
      await expect(assistant.getByLabel(t('assistant.topic'))).toHaveValue(
        /^CCSS\.Math\.Content\.3\.NF\.A\.1: /u,
      );
      await page.goto(mapPath);
      await row(fractions)
        .getByRole('button', { name: t('standards.earlierRemoveFor', names) })
        .click();
      await expect(row(fractions).getByText(t('standards.earlierChosen'))).toHaveCount(0);
    });

    await test.step('a grade no class follows yet can be scheduled too, and all fits a phone', async () => {
      const schedule = `/${locale}/app/school/curriculum-map/schedule`;
      await page.goto(schedule);
      await expect(page.getByTestId('schedule-choice')).toHaveCount(1);
      expect(await axe(page)).toEqual([]);
      const form = page.getByRole('form', { name: t('standards.scheduleAnother') });
      await form.getByLabel(t('standards.subject'), { exact: true }).selectOption('art');
      await form.getByLabel(t('standards.grade'), { exact: true }).selectOption('5');
      await form.getByRole('button', { name: t('standards.scheduleContinue') }).click();
      await expect(form.getByText(t('standards.mapNoStandards'))).toBeVisible();
      await form.getByLabel(t('standards.subject'), { exact: true }).selectOption('math');
      await form.getByRole('button', { name: t('standards.scheduleContinue') }).click();
      // The school already said when its year starts.
      await expect(page.getByLabel(t('standards.scheduleFirstMonth'), { exact: true })).toHaveValue(
        String(yearStart),
      );
      const fifth = page.url();
      await page.setViewportSize({ width: 320, height: 640 });
      for (const path of [schedule, fifth, mapPath, `/${locale}/app/school/curriculum-map`]) {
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
