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
const fractions = '4.NF.A.2';
const multiply = '4.OA.A.1';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const percent = (value: number) => t('skills.followUpPercent', { percent: value });

  // 2.0 step 2.6 gate: the profile matches confirmed grades; another school can't see it.
  test(`a student's learning profile shows strengths, growth, support history and supports (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    const email = await signUp(page, locale, uniqueEmail('profile'));
    await setPreviewOf(email, true);
    const classPath = await classWithStudents(page, locale);
    await page.goto(`${classPath}/gradebook`);
    await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
    await expect(page.getByRole('button', { name: t('gradebook.useStandard') })).toBeHidden();
    // Ana: 30% then 40% on fractions (needs reteaching), 90% twice on multiplying (demonstrated).
    await gradedTest(page, locale, 'Compare 1', [fractions], { [ana]: 3, [ben]: 9, [cara]: 7 });
    await gradedTest(page, locale, 'Compare 2', [fractions], { [ana]: 4, [ben]: 8, [cara]: 7 });
    await gradedTest(page, locale, 'Times 1', [multiply], { [ana]: 9, [ben]: 9, [cara]: 9 });
    await gradedTest(page, locale, 'Times 2', [multiply], { [ana]: 9, [ben]: 9, [cara]: 9 });

    // A support plan for Ana's group, approved as drafted.
    await page.goto(`${classPath}/skills`);
    await page
      .getByRole('region', { name: fractions })
      .getByTestId('group-reteach')
      .getByRole('button', { name: t('skills.planDraft') })
      .click();
    await expect(page.getByText(t('skills.planDraftNote'))).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: t('skills.planApprove') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.planSaved'));

    // The student's page opens on the learning profile.
    await page.goto(classPath);
    await page.getByRole('link', { name: 'Zayas', exact: true }).click();
    const tabs = page.getByRole('navigation', { name: t('skills.tabsLabel') });
    await expect(tabs.getByRole('link', { name: t('skills.tabProfile') })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ana Zayas');
    const studentUrl = page.url();
    expect(studentUrl).toContain('/students/');
    await expect(page.getByTestId('stat-demonstrated')).toContainText('1');
    await expect(page.getByTestId('stat-progress')).toContainText('1');
    await expect(page.getByRole('list', { name: t('skills.profileStrengths') })).toContainText(
      multiply,
    );
    await expect(page.getByRole('list', { name: t('skills.profileWorkingOn') })).toContainText(
      fractions,
    );

    // The skill map: fractions first (most urgent), with its growth line, oldest first.
    const tiles = page.getByTestId('skill-tile');
    await expect(tiles).toHaveCount(2);
    await expect(tiles.first()).toHaveAttribute('aria-pressed', 'true');
    const growth = page.getByTestId('growth-panel');
    await expect(growth.getByRole('heading')).toHaveText(
      t('skills.profileGrowth', { code: fractions }),
    );
    const line = growth.getByRole('list', { name: t('skills.profileGrowth', { code: fractions }) });
    await expect(line.getByRole('listitem')).toHaveText([
      t('skills.profileGrowthPoint', { title: 'Compare 1', percent: 30 }),
      t('skills.profileGrowthPoint', { title: 'Compare 2', percent: 40 }),
    ]);
    // A point's tooltip, by keyboard.
    await growth
      .getByLabel(t('skills.profileGrowthPoint', { title: 'Compare 2', percent: 40 }))
      .focus();
    await expect(growth.getByRole('status')).toContainText(percent(40));
    await tiles.filter({ hasText: multiply }).click();
    await expect(growth.getByRole('heading')).toHaveText(
      t('skills.profileGrowth', { code: multiply }),
    );

    // Support history: the plan with Ana's score when it was approved.
    const plan = page.getByTestId('profile-plan');
    await expect(plan).toContainText(t('skills.group_reteach'));
    await expect(plan).toContainText(percent(35));
    await expect(plan).toContainText(t('skills.profileNoOutcome'));

    // The teacher sets what helps and an interest; they stay.
    const supports = page.getByRole('form', { name: t('skills.supportsTitle') });
    await supports.getByRole('checkbox', { name: t('skills.support_visuals') }).check();
    await supports.getByRole('checkbox', { name: t('skills.support_extra_time') }).check();
    await supports.getByLabel(t('skills.interestLabel', { number: 1 })).fill('Baseball');
    await supports.getByRole('button', { name: t('skills.supportsSave') }).click();
    await expect(
      page.getByRole('status').filter({ hasText: t('skills.supportsSaved') }),
    ).toBeVisible();
    await page.reload();
    const saved = page.getByRole('form', { name: t('skills.supportsTitle') });
    await expect(saved.getByRole('checkbox', { name: t('skills.support_visuals') })).toBeChecked();
    await expect(
      saved.getByRole('checkbox', { name: t('skills.support_extra_time') }),
    ).toBeChecked();
    await expect(
      saved.getByRole('checkbox', { name: t('skills.support_breaks') }),
    ).not.toBeChecked();
    await expect(saved.getByLabel(t('skills.interestLabel', { number: 1 }))).toHaveValue(
      'Baseball',
    );
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`learning-profile-${locale}.png`),
      fullPage: true,
    });

    // Printing hides the tabs and buttons and keeps the profile.
    await page.emulateMedia({ media: 'print' });
    await expect(tabs).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.emulateMedia({ media: 'screen' });

    // The other tabs hold the grades and work, and the notes.
    await tabs.getByRole('link', { name: t('skills.tabWork') }).click();
    await expect(page.getByRole('heading', { name: t('student360.timeline') })).toBeVisible();
    await tabs.getByRole('link', { name: t('skills.tabNotes') }).click();
    await expect(page.getByRole('heading', { name: t('student360.notes') })).toBeVisible();
    expect(await axe(page)).toEqual([]);

    // Another school's teacher cannot open it.
    const other = await browser.newContext();
    const outsider = await other.newPage();
    await setPreviewOf(await signUp(outsider, locale, uniqueEmail('outsider')), true);
    const response = await outsider.goto(studentUrl);
    expect(response?.status()).toBe(404);
    await other.close();

    // Without the preview, the student page is as it was: no tabs.
    await setPreviewOf(email, false);
    await page.goto(studentUrl);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ana Zayas');
    await expect(tabs).toBeHidden();
  });
}
