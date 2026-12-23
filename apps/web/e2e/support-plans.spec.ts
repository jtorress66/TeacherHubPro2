import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { classWithStudents, signUp, uniqueEmail } from './helpers.ts';
import { gradedTest } from './skills-helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const ana = 'Zayas, Ana';
const ben = 'Acosta, Ben';
const cara = 'Morales, Cara';
const code = '4.NF.A.2';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // 2.0 step 2.4 gate: draft, edit, approve, materials created.
  test(`a skill group gets an AI support plan the teacher edits and approves (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const email = await signUp(page, locale, uniqueEmail('plans'));
    await setPreviewOf(email, true);
    const classPath = await classWithStudents(page, locale);
    await page.goto(`${classPath}/gradebook`);
    await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
    await expect(page.getByRole('button', { name: t('gradebook.useStandard') })).toBeHidden();
    // Ana 7/20 needs reteaching, Cara 14/20 practice, Ben 17/20 has demonstrated it.
    await gradedTest(page, locale, 'Compare 1', [code], { [ana]: 3, [ben]: 9, [cara]: 7 });
    await gradedTest(page, locale, 'Compare 2', [code], { [ana]: 4, [ben]: 8, [cara]: 7 });

    // On the Skills page, each group with students has its own button.
    await page.goto(`${classPath}/skills`);
    const standard = page.getByRole('region', { name: code });
    const reteach = standard.getByTestId('group-reteach');
    await expect(reteach).toContainText('Ana Zayas');
    await expect(standard.getByTestId('group-not_enough')).not.toContainText(t('skills.planDraft'));
    await expect(standard.getByText(t('skills.planDraftHint'))).toBeVisible();
    await reteach.getByRole('button', { name: t('skills.planDraft') }).click();

    // The AI's draft (the local stand-in) comes back as a form.
    await expect(page.getByText(t('skills.planDraftNote'))).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('skills.planTitle'));
    await expect(page.getByText(code, { exact: true })).toBeVisible();
    await expect(
      page.getByText(t('skills.planFor', { group: t('skills.group_reteach'), count: 1 }), {
        exact: false,
      }),
    ).toBeVisible();
    const form = page.getByRole('form', { name: t('skills.planTitle') });
    await expect(form.getByLabel(t('skills.planGoal'))).toHaveValue(`Local draft: ${code}`);
    await expect(form.getByLabel(t('skills.planActivity', { number: 1 }))).toHaveValue(
      'Warm-up: 5 quick questions',
    );
    // Supports suggested for the skill, with the group's student to tick; nobody is ticked.
    const numberLine = form.getByTestId('suggested-number_line');
    const visuals = form.getByTestId('suggested-visuals');
    await expect(numberLine).toContainText('Local draft: 1/2 = 2/4');
    await expect(numberLine.getByRole('checkbox', { name: 'Ana Zayas' })).not.toBeChecked();
    await expect(visuals.getByRole('checkbox', { name: 'Ana Zayas' })).not.toBeChecked();
    // Students of the other groups are not offered.
    await expect(form).not.toContainText('Acosta');
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`plan-draft-${locale}.png`),
      fullPage: true,
    });

    // A minutes value out of range comes back with the problem, keeping the teacher's edits.
    const goal = 'Compare fractions using 1/2 as a benchmark';
    await form.getByLabel(t('skills.planGoal')).fill(goal);
    await form.getByLabel(t('skills.planMinutes')).first().fill('90');
    await form.getByRole('checkbox', { name: t('skills.planMaterial_quiz') }).uncheck();
    await numberLine.getByRole('checkbox', { name: 'Ana Zayas' }).check();
    await form.getByRole('button', { name: t('skills.planApprove') }).click();
    await expect(form.getByText(t('errors.outOfRangeBetween', { min: 5, max: 60 }))).toBeVisible();
    await expect(form.getByLabel(t('skills.planGoal'))).toHaveValue(goal);
    await expect(
      form.getByRole('checkbox', { name: t('skills.planMaterial_quiz') }),
    ).not.toBeChecked();
    await expect(numberLine.getByRole('checkbox', { name: 'Ana Zayas' })).toBeChecked();
    await page.setViewportSize({ width: 320, height: 640 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.setViewportSize({ width: 1280, height: 720 });
    await form.getByLabel(t('skills.planMinutes')).first().fill('15');
    await form.getByRole('button', { name: t('skills.planApprove') }).click();

    // The approved plan shows under its standard, with links to make its materials.
    await expect(page.getByRole('status')).toHaveText(t('skills.planSaved'));
    const plan = standard.getByTestId('support-plan');
    await expect(plan).toContainText(goal);
    await expect(plan).toContainText(t('skills.group_reteach'));
    await expect(plan).toContainText(
      t('skills.planActivityLine', { text: 'Warm-up: 5 quick questions', minutes: 15 }),
    );
    await expect(plan.getByRole('link', { name: t('skills.planMake_quiz') })).toHaveCount(0);
    await expect(plan).toContainText(
      t('skills.planSupportLine', { support: t('skills.support_number_line'), names: 'Ana Zayas' }),
    );
    await expect(plan).not.toContainText(t('skills.support_visuals'));
    expect(await axe(page)).toEqual([]);
    await plan.screenshot({ path: test.info().outputPath(`support-plan-${locale}.png`) });

    // The worksheet opens the assistant, filled in from the plan.
    await plan.getByRole('link', { name: t('skills.planMake_worksheet') }).click();
    await expect(page.getByText(t('assistant.prefilled'))).toBeVisible();
    await expect(page.getByLabel(t('assistant.topic'))).toHaveValue(new RegExp(code));
    await page.goBack();

    // The game opens the game maker, filled in the same way.
    await standard
      .getByTestId('support-plan')
      .getByRole('link', { name: t('skills.planMake_game') })
      .click();
    await expect(page.getByText(t('games.prefilled'))).toBeVisible();
    const aiGame = page.getByRole('form', { name: t('games.aiTitle') });
    await expect(aiGame.getByLabel(t('games.topic'))).toHaveValue(new RegExp(code));

    // Ana's page now has the number line on, and only that. Asked again, the plan says so.
    await page.goto(classPath);
    await page.getByRole('link', { name: 'Zayas', exact: true }).click();
    const helps = page.getByRole('form', { name: t('skills.supportsTitle') });
    await expect(
      helps.getByRole('checkbox', { name: t('skills.support_number_line'), exact: true }),
    ).toBeChecked();
    await expect(helps.getByRole('checkbox', { checked: true })).toHaveCount(1);
    await page.goto(`${classPath}/skills`);
    await reteach.getByRole('button', { name: t('skills.planDraft') }).click();
    await expect(numberLine).toContainText(t('skills.planSupportHas', { names: 'Ana Zayas' }), {
      timeout: 30_000,
    });
    await expect(numberLine.getByRole('checkbox')).toHaveCount(0);

    // Ben's group has shown the skill: enrichment, with no supports suggested.
    await page.goto(`${classPath}/skills`);
    await standard
      .getByTestId('group-demonstrated')
      .getByRole('button', { name: t('skills.planDraft') })
      .click();
    await expect(page.getByText(t('skills.planDraftNote'))).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(t('skills.planSupportsEnrichment'))).toBeVisible();
    await expect(page.getByTestId(/^suggested-/u)).toHaveCount(0);

    // The approval is in the Approvals log, counted by students, never named.
    await page.goto(`/${locale}/app/approvals`);
    const row = page.getByRole('row', {
      name: new RegExp(t('activity.action_ai_support_plan_approved')),
    });
    await expect(row).toContainText(t('approvals.studentsInPlan', { count: 1 }));
    await expect(row).toContainText(code);
    // The teacher's name is there; the student's is not.
    await expect(row).not.toContainText('Zayas');

    // Without the preview, the Skills page is not there.
    await setPreviewOf(email, false);
    const response = await page.goto(`${classPath}/skills`);
    expect(response?.status()).toBe(404);
  });
}
