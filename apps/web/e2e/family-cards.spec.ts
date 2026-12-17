import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';
import { gradedTest } from './skills-helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const ana = 'Zayas, Ana';
const ben = 'Acosta, Ben';
const cara = 'Morales, Cara';
const code = '4.NF.A.2';
const zh = createTranslator('zh');

/** Historia 6: Ana Zayas, Ben Acosta (whose family reads Chinese) and Cara Morales. */
async function classWithChineseFamily(page: Page, locale: Locale): Promise<string> {
  const t = createTranslator(locale);
  await page.getByRole('link', { name: t('nav.classes'), exact: true }).click();
  const form = page.getByRole('form', { name: t('classes.newClass') });
  await form.getByLabel(t('classes.name')).fill('Historia 6');
  await form.getByRole('button', { name: t('classes.create') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Historia 6');
  const roster = page.getByRole('form', { name: t('students.importTitle') });
  await roster.getByLabel(t('students.file')).setInputFiles({
    name: 'roster.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      'First name,Last name,Family language\nAna,Zayas,\nBen,Acosta,Chinese\nCara,Morales,\n',
      'utf8',
    ),
  });
  await roster.getByRole('button', { name: t('students.import') }).click();
  await expect(page.getByRole('status')).toHaveText(t('students.imported', { count: 3 }));
  return new URL(page.url()).pathname;
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // 2.0 step 2.8 gate: families see only cards the teacher approved, in their language.
  test(`a family sees the skill card the teacher checked and shared, in its language (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    const email = await signUp(page, locale, uniqueEmail('family-cards'));
    await setPreviewOf(email, true);
    const classPath = await classWithChineseFamily(page, locale);
    await page.goto(`${classPath}/gradebook`);
    await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
    await expect(page.getByRole('button', { name: t('gradebook.useStandard') })).toBeHidden();
    // Ana needs reteaching, Cara practice; Ben has demonstrated the skill.
    await gradedTest(page, locale, 'Compare 1', [code], { [ana]: 3, [ben]: 9, [cara]: 7 });
    await gradedTest(page, locale, 'Compare 2', [code], { [ana]: 4, [ben]: 8, [cara]: 7 });

    // The family's link, opened before anything is shared: no skill cards.
    await page.goto(`${classPath}/portal-links`);
    await page
      .getByRole('button', { name: t('portalLinks.showLink') })
      .first()
      .click();
    const link = (await page.getByTestId('portal-link').first().getAttribute('href')) ?? '';
    const family = await (await browser.newContext()).newPage();
    const familyUrl = link.replace(/\/[a-z]{2}\/p\//u, '/zh/p/');
    await family.goto(familyUrl);
    await expect(family.getByRole('heading', { level: 1 })).toContainText('Ben');
    await expect(family.getByTestId('family-card')).toHaveCount(0);

    // The AI drafts the card from the standard alone; it stays hidden from families.
    await page.goto(`${classPath}/skills`);
    const row = page.getByTestId('family-card-row');
    await expect(row).toContainText(t('skills.familyCardHint'));
    await row.getByRole('button', { name: t('skills.familyCardDraft') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('skills.familyCardTitle'));
    const form = page.getByRole('form', { name: t('skills.familyCardTitle') });
    await expect(form.getByLabel(t('skills.familyCardFieldTitle'), { exact: true })).toHaveValue(
      `Local card: ${code}`,
      { timeout: 60_000 },
    );
    await expect(page.getByTestId('family-card-status')).toHaveText(
      t('skills.familyCardNotShared'),
    );
    await expect(page.getByText(t('skills.familyCardDraftNote'))).toBeVisible();

    // The teacher rewrites the title, then asks for the Chinese version and checks it.
    await form
      .getByLabel(t('skills.familyCardFieldTitle'), { exact: true })
      .fill('Comparing fractions');
    await form.getByRole('button', { name: t('skills.familyCardSave') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.familyCardSaved'));
    await expect(page.getByTestId('family-card')).toContainText('Comparing fractions');
    await expect(form).toContainText(t('skills.familyCardLanguages', { languages: '中文' }));
    await form.getByRole('button', { name: t('skills.familyCardTranslate') }).click();
    const chinese = t('skills.familyCardTranslationTitle', { language: '中文' });
    await expect(form.getByLabel(chinese)).toBeVisible({ timeout: 60_000 });
    await form.getByLabel(chinese).fill('比较分数');
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`family-card-teacher-${locale}.png`),
      fullPage: true,
    });

    // Not shared yet: the family still sees nothing.
    await family.reload();
    await expect(family.getByTestId('family-card')).toHaveCount(0);

    // Shared: the family sees the checked Chinese card, with Ben's progress in a kind word.
    await form.getByRole('button', { name: t('skills.familyCardShare') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.familyCardSharedDone'));
    await expect(page.getByTestId('family-card-status')).toHaveText(t('skills.familyCardShared'));
    await family.reload();
    const card = family.getByTestId('family-card');
    await expect(card).toHaveCount(1);
    await expect(card.getByRole('heading', { level: 3 })).toHaveText('比较分数');
    await expect(card.getByTestId('family-progress')).toHaveText(
      zh('skills.familyProgress_shows_it'),
    );
    await expect(card).toContainText(zh('skills.familyTranslated'));
    await card.getByText(zh('skills.familyTryAtHome', { minutes: 10 })).click();
    await expect(card.getByRole('listitem')).toHaveCount(2);
    for (const level of ['reteach', 'practice', 'demonstrated', 'not_enough'] as const) {
      await expect(family.locator('main')).not.toContainText(zh(`skills.group_${level}`));
    }
    expect(await axe(family)).toEqual([]);
    await family.screenshot({
      path: test.info().outputPath(`family-card-portal-${locale}.png`),
      fullPage: true,
    });

    // The skills page shows the card as shared; stopping takes it off the family's portal.
    await page.goto(`${classPath}/skills`);
    await expect(row).toContainText(t('skills.familyCardShared'));
    await row.getByRole('link', { name: `${t('skills.familyCardOpen')} →` }).click();
    await page.getByRole('button', { name: t('skills.familyCardStop') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.familyCardStoppedDone'));
    await family.reload();
    await expect(family.getByTestId('family-card')).toHaveCount(0);
  });
}
