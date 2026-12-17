import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { classWithStudents, signUp, studentLink, uniqueEmail } from './helpers.ts';
import { gradedTest } from './skills-helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const ana = 'Zayas, Ana';
const ben = 'Acosta, Ben';
const cara = 'Morales, Cara';
const code = '4.NF.A.2';

/** The local stand-in asks "Which number is larger: A or B?"; this answers it right. */
async function answerRight(student: Page, n: number) {
  const question = student.getByRole('group', { name: new RegExp(`^${String(n)}\\. `, 'u') });
  const numbers = ((await question.locator('legend').textContent()) ?? '').match(/\d+/gu) ?? [];
  const [, , larger = ''] = numbers;
  await question.getByRole('button', { name: larger, exact: true }).click();
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // 2.0 step 2.7 gate: levels suggest a path; the teacher approves; the student sees it.
  test(`skill levels suggest learning paths the teacher drafts and assigns (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    const email = await signUp(page, locale, uniqueEmail('paths'));
    await setPreviewOf(email, true);
    const classPath = await classWithStudents(page, locale);
    const link = await studentLink(page, locale, classPath, 'Ana');
    await page.goto(`${classPath}/gradebook`);
    await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
    await expect(page.getByRole('button', { name: t('gradebook.useStandard') })).toBeHidden();
    // Ana 7/20 needs reteaching, Cara 14/20 practice, Ben 17/20 has demonstrated it.
    await gradedTest(page, locale, 'Compare 1', [code], { [ana]: 3, [ben]: 9, [cara]: 7 });
    await gradedTest(page, locale, 'Compare 2', [code], { [ana]: 4, [ben]: 8, [cara]: 7 });

    // Each student's levels suggest a kind of path, with its standard.
    await page.goto(`${classPath}/skills`);
    const panel = page.getByRole('region', { name: t('skills.pathsTitle') });
    const row = (name: string) => panel.getByTestId('skill-path-row').filter({ hasText: name });
    await expect(row('Ana Zayas')).toContainText(t('skills.focus_reteach'));
    await expect(row('Ana Zayas')).toContainText(code);
    await expect(row('Cara Morales')).toContainText(t('skills.focus_practice'));
    await expect(row('Ben Acosta')).toContainText(t('skills.focus_stretch'));
    await expect(
      panel.getByText(t('skills.pathsReady', { count: 3 }), { exact: false }),
    ).toBeVisible();
    await expect(panel.getByText(t('skills.pathsAi'))).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await panel.screenshot({ path: test.info().outputPath(`skill-paths-${locale}.png`) });

    // The teacher leaves Ben out and drafts the other two.
    await panel.getByLabel(t('skills.pathsChoose', { name: 'Ben Acosta' })).uncheck();
    await expect(
      panel.getByText(t('skills.pathsReady', { count: 2 }), { exact: false }),
    ).toBeVisible();
    await panel.getByRole('button', { name: t('skills.pathsDraft') }).click();
    const drafts = page.getByRole('list', { name: t('learning.toReview') });
    await expect(drafts.getByRole('link', { name: 'Local learning path' })).toHaveCount(2, {
      timeout: 60_000,
    });
    await expect(drafts).not.toContainText(t('learning.forStudent', { name: 'Ben' }));
    const anaDraft = drafts
      .getByRole('listitem')
      .filter({ hasText: t('learning.forStudent', { name: 'Ana' }) });
    await expect(anaDraft.getByTestId('path-focus')).toContainText(t('skills.focus_reteach'));

    // A draft is not on the student's link yet.
    const student = await (await browser.newContext()).newPage();
    await student.goto(link);
    await expect(student.getByRole('heading', { name: t('learning.yourPaths') })).toHaveCount(0);

    // The teacher reviews Ana's path (reteach, its standard) and assigns it.
    await anaDraft.getByRole('link', { name: 'Local learning path' }).click();
    await expect(page.getByRole('button', { name: t('learning.assign') })).toBeVisible();
    const focus = page.getByTestId('path-focus');
    await expect(focus).toContainText(t('skills.focus_reteach'));
    await expect(focus).toContainText(code);
    await page.getByRole('button', { name: t('learning.assign') }).click();
    await expect(page.getByText(t('learning.status_assigned'), { exact: true })).toBeVisible();

    // The student sees it, labelled as practice, and does lesson 1.
    await student.reload();
    await expect(student.getByTestId('path-focus')).toHaveText(t('skills.studentFocus_reteach'));
    await expect(student.getByText(t('skills.practiceOnly'))).toBeVisible();
    expect(
      (await new AxeBuilder({ page: student }).withTags(['wcag2a', 'wcag2aa']).analyze())
        .violations,
    ).toEqual([]);
    await student.getByRole('link', { name: 'Local learning path' }).click();
    await student.getByRole('link', { name: 'Local lesson 1' }).click();
    for (const n of [1, 2, 3]) await answerRight(student, n);
    await student.getByRole('button', { name: t('learning.submit') }).click();
    await expect(student.getByRole('status')).toHaveText(
      t('learning.score', { score: 3, total: 3, percent: 100 }),
    );
    await student.context().close();

    // Practice never changes a level: Ana still needs reteaching; her row shows the path.
    await page.goto(`${classPath}/skills`);
    const standard = page.getByRole('region', { name: code });
    await expect(standard.getByTestId('group-reteach')).toContainText('Ana Zayas');
    await expect(row('Ana Zayas')).toContainText(t('skills.pathsOpen_assigned'));
    await expect(row('Cara Morales')).toContainText(t('skills.pathsOpen_draft'));

    // Ana's profile lists the path as practice, with her progress.
    await standard.getByTestId('group-reteach').getByRole('link', { name: 'Ana Zayas' }).click();
    const practice = page.getByTestId('practice-path');
    await expect(practice).toContainText('Local learning path');
    await expect(practice).toContainText(t('learning.lessonsOf', { done: 1, total: 4 }));
    await expect(practice.getByTestId('path-focus')).toContainText(t('skills.focus_reteach'));
    await expect(page.getByText(t('skills.practiceHint'))).toBeVisible();
    expect(await axe(page)).toEqual([]);
  });
}
