import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { classWithStudents, signUp, uniqueEmail, openMore } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // Learning-differences support, part 3A gate: in a preview school, a learning path builds in
  // the student's own support areas (on by default), AI games, item explanations and projects
  // offer the support switches, and the study helper settings say how it explains for a student
  // with supports.
  test(`learning paths, games and the study helper follow learning supports (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const email = await signUp(page, locale, uniqueEmail('activity-supports'));
    const classPath = await classWithStudents(page, locale);

    // With 2.0 turned off for the school: no switches on the path or game forms.
    await setPreviewOf(email, false);
    await page.goto(`/${locale}/app/learning`);
    const pathForm = page.getByRole('form', { name: t('learning.draftTitle') });
    await expect(pathForm).toBeVisible();
    await expect(pathForm.getByLabel(t('learning.studentSupports'))).toHaveCount(0);
    await page.goto(`/${locale}/app/games`);
    await expect(page.getByRole('group', { name: t('skills.materialSupports') })).toHaveCount(0);

    await setPreviewOf(email, true);

    // Ana needs reading support.
    await page.goto(classPath);
    await page.getByRole('link', { name: 'Zayas', exact: true }).click();
    const supports = page.getByRole('form', { name: t('skills.supportsTitle') });
    await supports.getByRole('checkbox', { name: t('skills.support_easy_font') }).check();
    await supports.getByRole('button', { name: t('skills.supportsSave') }).click();
    await expect(
      page.getByRole('status').filter({ hasText: t('skills.supportsSaved') }),
    ).toBeVisible();

    // The path form builds in her supports by default, and says only the areas reach the AI.
    await page.goto(`/${locale}/app/learning`);
    const switchBox = pathForm.getByLabel(t('learning.studentSupports'));
    await expect(switchBox).toBeChecked();
    await expect(pathForm.getByText(t('learning.studentSupportsHelp'))).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await pathForm
      .getByLabel(t('learning.student'), { exact: true })
      .selectOption({ label: 'Ana Zayas' });
    await pathForm.getByLabel(t('learning.topic')).fill('Comparing numbers');
    await pathForm.getByLabel(t('learning.lessonCount')).fill('3');
    await pathForm.getByRole('button', { name: t('learning.draft') }).click();

    // Each lesson of her draft starts by explaining its key word.
    const drafts = page.getByRole('list', { name: t('learning.toReview') });
    await expect(drafts.getByRole('link')).toHaveText('Local learning path', { timeout: 30_000 });
    await drafts.getByRole('link').click();
    const editor = page.getByRole('form', { name: t('learning.edit') });
    // (the local stand-in's key word; the real AI picks the lesson's own)
    await expect(editor.locator('#lesson-0-content')).toHaveValue(/^\*\*number line\*\*/u);

    // AI games offer the support switches.
    await page.goto(`/${locale}/app/games`);
    await openMore(page);
    const gameSwitches = page.getByRole('group', { name: t('skills.materialSupports') });
    await expect(gameSwitches).toBeVisible();
    await expect(gameSwitches.getByRole('checkbox')).toHaveCount(6);
    expect(await axe(page)).toEqual([]);

    // The study helper settings say how it explains for a student with supports.
    await page.goto(classPath);
    await page.getByRole('link', { name: t('skills.helperNav') }).click();
    const settings = page.getByRole('form', { name: t('skills.helperSettings') });
    await expect(settings.getByText(t('skills.helperSupportsNote'))).toBeVisible();
    expect(await axe(page)).toEqual([]);
  });
}
