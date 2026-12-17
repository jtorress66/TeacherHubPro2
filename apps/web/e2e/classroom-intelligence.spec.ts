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

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // 2.0 step 2.3 gate: a class with confirmed results shows the right groups and evidence.
  test(`Classroom Intelligence groups a class by skill, with the evidence (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const email = await signUp(page, locale, uniqueEmail('intel'));
    await setPreviewOf(email, true);
    const classPath = await classWithStudents(page, locale);
    await page.goto(`${classPath}/gradebook`);
    await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
    await expect(page.getByRole('button', { name: t('gradebook.useStandard') })).toBeHidden();

    // 4.NF.A.1: Ana 17/20 demonstrated, Ben 15/20 practice, Cara 10/20 reteach.
    await gradedTest(page, locale, 'Fractions 1', ['4.NF.A.1'], { [ana]: 9, [ben]: 7, [cara]: 4 });
    await gradedTest(page, locale, 'Fractions 2', ['4.NF.A.1'], { [ana]: 8, [ben]: 8, [cara]: 6 });
    // 4.NF.A.2: only Ana has two tests (11/20, reteach); Ben has one, Cara none.
    await gradedTest(page, locale, 'Compare 1', ['4.NF.A.2'], { [ana]: 5, [ben]: 5 });
    await gradedTest(page, locale, 'Compare 2', ['4.NF.A.2'], { [ana]: 6 });

    // The Command Center: coloured bars for the class, counts written beside them.
    await page.goto(`/${locale}/app`);
    const card = page.getByRole('region', { name: t('skills.intelligenceTitle') });
    const summaries = card.getByTestId('skill-summary');
    await expect(summaries).toHaveCount(2);
    await expect(summaries.nth(0)).toContainText('4.NF.A.1');
    for (const level of ['reteach', 'practice', 'demonstrated'] as const) {
      await expect(summaries.nth(0)).toContainText(
        t('skills.barCount', { count: 1, level: t(`skills.level_${level}`) }),
      );
    }
    const reteach = summaries.nth(0).locator('.skill-bar-segment.skill-reteach');
    await expect(reteach).toHaveCSS('background-color', 'rgb(224, 70, 106)');
    await expect(summaries.nth(1)).toContainText('4.NF.A.2');
    await expect(summaries.nth(1)).toContainText(
      t('skills.barCount', { count: 2, level: t('skills.level_not_enough') }),
    );
    expect(await axe(page)).toEqual([]);
    await card.screenshot({ path: test.info().outputPath(`intelligence-${locale}.png`) });

    // The class's Skills page: the groups and the evidence behind them.
    await card.getByRole('link', { name: t('skills.seeAll') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t('skills.classTitle', { name: 'Historia 6' }),
    );
    const fractions = page.getByRole('region', { name: '4.NF.A.1' });
    await expect(fractions).toContainText(t('skills.basedOn', { questions: 6, assignments: 2 }));
    await expect(fractions.getByTestId('group-reteach')).toContainText('Cara Morales');
    await expect(fractions.getByTestId('group-reteach')).toContainText('50');
    await expect(fractions.getByTestId('group-practice')).toContainText('Ben Acosta');
    await expect(fractions.getByTestId('group-demonstrated')).toContainText('Ana Zayas');
    const compare = page.getByRole('region', { name: '4.NF.A.2' });
    await expect(compare.getByTestId('group-reteach')).toContainText('Ana Zayas');
    await expect(compare.getByTestId('group-not_enough')).toContainText('Ben Acosta');
    await expect(compare.getByTestId('group-not_enough')).toContainText('Cara Morales');
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: test.info().outputPath(`skills-${locale}.png`), fullPage: true });

    // Each name opens the student's own Skills section, which agrees.
    await fractions.getByRole('link', { name: 'Cara Morales' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cara Morales');
    const own = page.getByRole('region', { name: t('skills.heading') });
    await expect(own.getByTestId('skill-row').first()).toContainText(t('skills.level_reteach'));

    // Without the preview, the Command Center and class page are as they were.
    await setPreviewOf(email, false);
    await page.goto(`/${locale}/app`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(card).toBeHidden();
    await page.goto(classPath);
    await expect(page.getByRole('link', { name: t('skills.open'), exact: true })).toBeHidden();
  });
}
