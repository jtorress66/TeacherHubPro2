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

  // 2.0 step 2.5 gate: plan, follow-up results, outcome shown.
  test(`a plan's follow-up check shows before and after, and the teacher records the outcome (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const email = await signUp(page, locale, uniqueEmail('follow-up'));
    await setPreviewOf(email, true);
    const classPath = await classWithStudents(page, locale);
    await page.goto(`${classPath}/gradebook`);
    await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
    await expect(page.getByRole('button', { name: t('gradebook.useStandard') })).toBeHidden();
    // Ana 7/20 (35%) needs reteaching.
    await gradedTest(page, locale, 'Compare 1', [code], { [ana]: 3, [ben]: 9, [cara]: 7 });
    await gradedTest(page, locale, 'Compare 2', [code], { [ana]: 4, [ben]: 8, [cara]: 7 });

    // The plan: drafted (local stand-in) and approved as it is.
    await page.goto(`${classPath}/skills`);
    const standard = page.getByRole('region', { name: code });
    await standard
      .getByTestId('group-reteach')
      .getByRole('button', { name: t('skills.planDraft') })
      .click();
    await expect(page.getByText(t('skills.planDraftNote'))).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: t('skills.planApprove') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.planSaved'));

    // The follow-up check: Ana 9/10.
    await page.goto(`${classPath}/gradebook`);
    await gradedTest(page, locale, 'Check', [code], { [ana]: 9, [ben]: 9, [cara]: 8 });

    // Linked on the plan, it shows Ana's score before and after.
    await page.goto(`${classPath}/skills`);
    const plan = page.getByRole('region', { name: code }).getByTestId('support-plan');
    await expect(plan.getByText(t('skills.followUpHint'))).toBeVisible();
    // Nobody was ticked for a support, and the plan says so.
    await expect(plan.getByText(t('skills.planSupportsOnNone'))).toBeVisible();
    await plan.getByLabel(t('skills.followUpCheck')).selectOption({ label: 'Check' });
    await plan.getByRole('button', { name: t('skills.followUpLink') }).click();
    const row = plan.getByTestId('follow-up-row');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Ana Zayas');
    await expect(row).toContainText(t('skills.followUpPercent', { percent: 35 }));
    await expect(row).toContainText(t('skills.followUpPercent', { percent: 90 }));
    await expect(row).toContainText(t('skills.level_demonstrated'));
    await expect(row).toContainText(t('skills.followUpPoints', { change: '+55' }));
    await expect(plan.getByTestId('follow-up-summary')).toContainText(
      t('skills.followUpMovedUp', { moved: 1, total: 1 }),
    );
    await expect(plan.getByLabel(t('skills.followUpCheck'))).toHaveValue(/.+/);

    // The teacher records the outcome; it shows on the plan.
    const outcome = plan.getByRole('form', { name: t('skills.outcomeTitle') });
    await outcome.getByRole('radio', { name: t('skills.outcome_worked'), exact: true }).check();
    await outcome.getByLabel(t('skills.outcomeNote')).fill('Strips helped.');
    await outcome.getByRole('button', { name: t('skills.outcomeSave') }).click();
    const recorded = page
      .getByRole('region', { name: code })
      .getByTestId('support-plan')
      .getByTestId('plan-outcome');
    await expect(recorded).toContainText(t('skills.outcome_worked'));
    await expect(recorded).toContainText('Strips helped.');
    expect(await axe(page)).toEqual([]);
    await page
      .getByTestId('support-plan')
      .screenshot({ path: test.info().outputPath(`follow-up-${locale}.png`) });
    await page.screenshot({
      path: test.info().outputPath(`skills-plans-${locale}.png`),
      fullPage: true,
    });

    // The Command Center counts the approved plan as time saved, with how it counts.
    await page.goto(`/${locale}/app`);
    const saved = page.getByTestId('time-saved');
    await expect(saved).toContainText(t('skills.timeSavedShort', { minutes: 20 }));
    await saved.getByText(t('skills.timeSavedHow')).click();
    await expect(saved).toContainText(t('skills.timeSavedMethod'));
    await expect(saved).toContainText(
      t('skills.timeSaved_ai_support_plan_approved', { units: 1, minutes: 20 }),
    );
  });
}
