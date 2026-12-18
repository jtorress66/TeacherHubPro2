import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { formatPercent } from '../src/server/gradebook-display.ts';
import { setPreviewOf } from './database.ts';
import { classWithStudents, signUp, studentLink, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const fractions = '3.NF.A.1';
const title = 'Fair shares after the storm';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // 2.0 step 2.10 gate: the AI drafts, the teacher edits and assigns, a student hands in, the
  // AI suggests a grade and the teacher confirms it.
  test(`a real-world project is drafted, assigned, handed in and graded (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    const email = await signUp(page, locale, uniqueEmail('project'));
    await setPreviewOf(email, true);
    const classPath = await classWithStudents(page, locale);
    await page.goto(`${classPath}/gradebook`);
    await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
    await expect(page.getByRole('button', { name: t('gradebook.useStandard') })).toBeHidden();
    const link = await studentLink(page, locale, classPath, 'Ana');

    // The class page opens its projects, which explain the steps.
    await page.goto(classPath);
    await page.getByRole('link', { name: t('skills.projectNav') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('skills.projectNav'));
    await expect(page.getByText(t('skills.projectStep1'))).toBeVisible();
    await expect(page.getByText(t('skills.projectNone'))).toBeVisible();
    expect(await axe(page)).toEqual([]);

    // The AI drafts a three-day project on fractions (the worker's local stand-in).
    const form = page.getByRole('form', { name: t('skills.projectNew') });
    await form.getByLabel(t('skills.projectTyped')).fill(fractions);
    await form.getByLabel(t('skills.projectAngle')).fill('our town after the storm');
    await form.getByLabel(t('skills.projectDays')).fill('3');
    await form.getByRole('button', { name: t('skills.projectDraft') }).click();
    await expect(page.getByTestId('project-status')).toHaveText(t('skills.projectStatus_draft'), {
      timeout: 60_000,
    });
    await expect(page.getByText(t('skills.projectDraftNote'))).toBeVisible();
    const preview = page.getByRole('complementary', { name: t('skills.projectPreview') });
    await expect(preview).toContainText('Local step 3');
    await expect(preview.getByRole('table')).toContainText('Local criterion 1');

    // The teacher renames it and changes a part to hand in.
    const editor = page.getByRole('form', { name: t('skills.projectEdit') });
    await editor.getByLabel(t('skills.projectTitle')).fill(title);
    await editor
      .getByLabel(t('skills.projectDeliverable', { n: 1 }))
      .fill('Draw your plan and name each fraction.');
    await editor.getByRole('button', { name: t('skills.projectSave') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.projectSaved'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`project-editor-${locale}.png`),
      fullPage: true,
    });

    // Approved and assigned in the Project category, keeping the rubric in My rubrics.
    const assign = page.getByRole('form', { name: t('skills.projectAssignTitle') });
    await expect(assign.getByLabel(t('skills.projectCategory'))).toHaveValue(/.+/u);
    await assign.getByLabel(t('skills.projectPoints')).fill('20');
    await assign.getByLabel(t('skills.projectSaveRubric')).check();
    await assign.getByRole('button', { name: t('skills.projectAssign') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.projectAssignedDone'));
    await expect(page.getByTestId('project-status')).toHaveText(t('skills.projectStatus_assigned'));
    await expect(page.getByRole('form', { name: t('skills.projectEdit') })).toHaveCount(0);
    await page.goto(`/${locale}/app/rubrics`);
    await expect(page.getByRole('link', { name: title })).toBeVisible();

    // The student sees the problem, the steps by day and the rubric, and hands in both parts.
    const student = await (await browser.newContext()).newPage();
    await student.goto(link);
    await student.getByRole('link', { name: title }).click();
    await expect(student.getByText(t('skills.projectStudentEyebrow'))).toBeVisible();
    await expect(student.getByText('Local step 2: model it, practise it, check it')).toBeVisible();
    await expect(student.getByRole('table')).toContainText('Local level 4');
    expect(await axe(student)).toEqual([]);
    await student.screenshot({
      path: test.info().outputPath(`project-student-${locale}.png`),
      fullPage: true,
    });
    await student
      .getByLabel('Draw your plan and name each fraction.')
      .fill('Each family gets 1/4 of the bread.');
    await student.getByLabel('Local part 2: check it').fill('Because the parts are equal.');
    await student.getByRole('button', { name: t('student.submit') }).click();
    await expect(student.getByRole('status')).toContainText(
      t('student.submitted', { date: '' }).split(' ')[0] ?? '',
    );
    await student.context().close();

    // The AI suggests a grade from the rubric; the teacher confirms 18 of 20.
    await page.goto(`${classPath}/gradebook`);
    await page.getByRole('link', { name: title, exact: true }).click();
    await page.getByRole('link', { name: t('questions.submissions') }).click();
    const ana = page.getByTestId('submission-Zayas');
    await page.getByRole('button', { name: t('grading.gradeWithAi') }).click();
    await expect(ana).toContainText(t('grading.status_ai_graded'), { timeout: 60_000 });
    await ana.getByLabel(`${t('grading.score')} (/20)`).fill('18');
    await ana.getByRole('button', { name: t('grading.confirm') }).click();
    await expect(ana).toContainText(t('grading.confirmed', { score: 18, max: 20 }));
    await page.goto(`${classPath}/gradebook`);
    await expect(
      page.getByTestId('gradebook-row').filter({ hasText: 'Zayas' }).getByTestId('overall'),
    ).toHaveText(formatPercent(90, locale));

    // The approval is in the Approvals log.
    await page.goto(`/${locale}/app/approvals`);
    await expect(
      page.getByRole('cell', { name: new RegExp(t('activity.action_ai_project_assigned')) }),
    ).toBeVisible();
  });
}
