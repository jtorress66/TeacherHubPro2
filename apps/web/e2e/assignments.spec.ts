import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a teacher finds and makes assignments from the Assignments menu (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale, uniqueEmail('assign'));
    await classWithStudents(page, locale);

    // Assignments in the menu → the class → its Assignments page.
    await page
      .getByRole('navigation')
      .getByRole('link', { name: t('nav.assignments'), exact: true })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('assignmentsPage.title'));
    await page
      .getByRole('link', { name: t('assignmentsPage.openFor', { name: 'Historia 6' }) })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      `${t('assignmentsPage.title')}: Historia 6`,
    );
    await expect(page.getByText(t('assignmentsPage.none'))).toBeVisible();

    // A new class needs its grade categories first; then the form makes the assignment.
    await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
    const form = page.getByRole('form', { name: t('gradebook.newAssignment') });
    await form.getByLabel(t('gradebook.assignmentTitle')).fill('Planets quiz');
    await form
      .getByLabel(t('gradebook.category'), { exact: true })
      .selectOption({ label: t('gradebook.standard_quiz') });
    await form.getByRole('button', { name: t('gradebook.createAssignment') }).click();

    // Straight to its questions, the next step.
    await expect(page).toHaveURL(/\/assignments\/[^/]+\/questions$/u);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Planets quiz');

    // Listed, not yet visible to students, with a way back from the assignment.
    await page.getByRole('link', { name: `← ${t('questions.back')}` }).click();
    await page.getByRole('link', { name: `← ${t('assignmentsPage.back')}` }).click();
    const list = page.getByRole('list', { name: t('assignmentsPage.title') });
    const row = list.getByRole('listitem').filter({ hasText: 'Planets quiz' });
    await expect(row).toContainText(t('assignmentsPage.notReady'));
    await expect(row).toContainText(t('assignmentsPage.handedIn', { count: 0, total: 3 }));
    await expect(
      row.getByRole('link', { name: t('assignmentsPage.questionsFor', { title: 'Planets quiz' }) }),
    ).toBeVisible();
    expect(await axe(page)).toEqual([]);
  });
}
