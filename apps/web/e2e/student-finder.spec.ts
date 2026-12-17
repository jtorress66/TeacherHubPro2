import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** A second class, Ciencias 5, with one student: José Ríos. */
async function secondClass(page: Page, locale: Locale) {
  const t = createTranslator(locale);
  await page.getByRole('link', { name: t('nav.classes'), exact: true }).click();
  const form = page.getByRole('form', { name: t('classes.newClass') });
  await form.getByLabel(t('classes.name')).fill('Ciencias 5');
  await form.getByRole('button', { name: t('classes.create') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ciencias 5');
  const importForm = page.getByRole('form', { name: t('students.importTitle') });
  await importForm.getByLabel(t('students.file')).setInputFiles({
    name: 'roster.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('First name,Last name\nJosé,Ríos\n', 'utf8'),
  });
  await importForm.getByRole('button', { name: t('students.import') }).click();
  await expect(page.getByRole('status')).toHaveText(t('students.imported', { count: 1 }));
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`Student 360 in the menu finds a student and opens their page (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale);
    await classWithStudents(page, locale);
    await secondClass(page, locale);

    // The left panel opens the list of every student, by class.
    await page
      .getByRole('navigation')
      .getByRole('link', { name: t('student360.navLink'), exact: true })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('student360.finderTitle'));
    await expect(
      page.getByText(t('student360.finderCount', { students: 4, classes: 2 })),
    ).toBeVisible();
    const cards = page.getByTestId('finder-card');
    await expect(cards).toHaveCount(4);
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`student-finder-${locale}.png`),
      fullPage: true,
    });

    // Searching ignores accents and capitals; a class chip narrows the list.
    const search = page.getByLabel(t('student360.finderSearch'));
    await search.fill('jose rios');
    await expect(cards).toHaveCount(1);
    await expect(cards).toContainText('Ciencias 5');
    await search.fill('nobody');
    await expect(page.getByText(t('student360.finderNone'))).toBeVisible();
    await search.fill('');
    const classes = page.getByRole('group', { name: t('student360.finderClasses') });
    await classes.getByRole('button', { name: 'Historia 6' }).click();
    await expect(classes.getByRole('button', { name: 'Historia 6' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(cards).toHaveCount(3);
    await expect(page.getByTestId('finder-card').filter({ hasText: 'José' })).toHaveCount(0);

    // A card opens that student's Student 360.
    await page
      .getByRole('link', { name: t('student360.finderOpen', { name: 'Ana Zayas' }) })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ana Zayas');
    await expect(page).toHaveURL(/\/app\/classes\/[^/]+\/students\/[^/]+$/u);
  });
}
