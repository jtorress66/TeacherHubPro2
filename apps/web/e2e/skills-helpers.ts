import { expect, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';

/** From the gradebook: a 10-point test on the given standards, with each named student's score. */
export async function gradedTest(
  page: Page,
  locale: Locale,
  title: string,
  codes: readonly string[],
  scores: Readonly<Record<string, number>>,
) {
  const t = createTranslator(locale);
  const gradebook = page.url();
  const form = page.getByRole('form', { name: t('gradebook.newAssignment') });
  await form.getByLabel(t('gradebook.assignmentTitle')).fill(title);
  await form
    .getByLabel(t('gradebook.category'), { exact: true })
    .selectOption({ label: t('gradebook.standard_test') });
  await form.getByLabel(t('gradebook.points')).fill('10');
  await form.getByRole('button', { name: t('gradebook.createAssignment') }).click();
  await page.getByRole('link', { name: title, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
  for (const code of codes) {
    await page.getByLabel(t('standards.assignmentCode')).fill(code);
    await page.getByRole('button', { name: t('standards.assignmentAdd') }).click();
    await expect(page.getByRole('list', { name: t('standards.assignmentTitle') })).toContainText(
      code,
    );
  }
  for (const [name, score] of Object.entries(scores)) {
    await page.getByLabel(t('gradebook.scoreFor', { name })).fill(String(score));
    await page.getByLabel(t('gradebook.statusFor', { name })).selectOption('');
  }
  await page.getByRole('button', { name: t('gradebook.saveGrades') }).click();
  await expect(page.getByText(t('gradebook.gradesSaved'))).toBeVisible();
  await page.goto(gradebook);
}
