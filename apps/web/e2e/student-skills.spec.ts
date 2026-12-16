import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { classWithStudents, signUp, uniqueEmail } from './helpers.ts';
import { gradedTest } from './skills-helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // 2.0 step 2.2 gate: confirmed grades produce the expected levels.
  test(`confirmed grades give a 2.0 preview student a level on each standard (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const email = await signUp(page, locale, uniqueEmail('skills'));
    await setPreviewOf(email, true);
    const classPath = await classWithStudents(page, locale);
    await page.goto(`${classPath}/gradebook`);
    await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
    await expect(page.getByRole('button', { name: t('gradebook.useStandard') })).toBeHidden();

    await gradedTest(page, locale, 'Fractions 1', ['4.NF.A.1', '4.NF.B.3'], { 'Zayas, Ana': 9 });
    await gradedTest(page, locale, 'Fractions 2', ['4.NF.A.1'], { 'Zayas, Ana': 8 });
    await gradedTest(page, locale, 'Compare 1', ['4.NF.A.2'], { 'Zayas, Ana': 5 });
    await gradedTest(page, locale, 'Compare 2', ['4.NF.A.2'], { 'Zayas, Ana': 6 });

    const studentPage = `${classPath}/students`;
    await page.goto(classPath);
    await page.getByRole('link', { name: 'Zayas', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ana Zayas');
    expect(new URL(page.url()).pathname.startsWith(studentPage)).toBe(true);

    const skills = page.getByRole('region', { name: t('skills.heading') });
    const rows = skills.getByTestId('skill-row');
    await expect(rows).toHaveCount(3);
    // Most urgent first: 11 of 20 needs reteaching, 17 of 20 is demonstrated, one test is not enough.
    await expect(rows.nth(0)).toContainText('4.NF.A.2');
    await expect(rows.nth(0)).toContainText(t('skills.level_reteach'));
    await expect(rows.nth(0)).toContainText('55');
    await expect(rows.nth(1)).toContainText('4.NF.A.1');
    await expect(rows.nth(1)).toContainText(t('skills.level_demonstrated'));
    await expect(rows.nth(1)).toContainText('85');
    await expect(rows.nth(1).getByRole('link', { name: 'Fractions 2' })).toBeVisible();
    await expect(rows.nth(2)).toContainText('4.NF.B.3');
    await expect(rows.nth(2)).toContainText(t('skills.level_not_enough'));
    expect(await axe(page)).toEqual([]);

    // Without the preview, the student page is as it was.
    await setPreviewOf(email, false);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ana Zayas');
    await expect(skills).toBeHidden();
  });
}
