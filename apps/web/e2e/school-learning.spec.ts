import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { formatPercent } from '../src/server/gradebook-display.ts';
import { joinSchoolOf, setPreviewOf } from './database.ts';
import { continueHere, logIn, signUp, skipTour, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const standard = '4.NF.A.1';

/** A class with the given subject, grade and students (first names; last name "Test"). */
async function classOf(
  page: Page,
  locale: Locale,
  details: { name: string; subject: string; grade: string },
  firstNames: readonly string[],
): Promise<string> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/classes`);
  const form = page.getByRole('form', { name: t('classes.newClass') });
  await form.getByLabel(t('classes.name')).fill(details.name);
  await form.getByLabel(t('classes.subject')).fill(details.subject);
  await form.getByLabel(t('classes.grade')).fill(details.grade);
  await form.getByRole('button', { name: t('classes.create') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(details.name);
  const roster = ['First name,Last name', ...firstNames.map((n) => `${n},Test`)].join('\n');
  const importForm = page.getByRole('form', { name: t('students.importTitle') });
  await importForm.getByLabel(t('students.file')).setInputFiles({
    name: 'roster.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(`${roster}\n`, 'utf8'),
  });
  await importForm.getByRole('button', { name: t('students.import') }).click();
  await expect(page.getByRole('status')).toHaveText(
    t('students.imported', { count: firstNames.length }),
  );
  const classPath = new URL(page.url()).pathname;
  await page.goto(`${classPath}/gradebook`);
  await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
  await expect(page.getByRole('button', { name: t('gradebook.useStandard') })).toBeHidden();
  return classPath;
}

/** From the gradebook: a 10-point test on the standard, due on a day or undated, and scores. */
async function gradedTest(
  page: Page,
  locale: Locale,
  title: string,
  dueDate: string | null,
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
  if (dueDate !== null) await form.getByLabel(t('gradebook.dueDate')).fill(dueDate);
  await form.getByRole('button', { name: t('gradebook.createAssignment') }).click();
  await page.getByRole('link', { name: title, exact: true }).click();
  await page.getByLabel(t('standards.assignmentCode')).fill(standard);
  await page.getByRole('button', { name: t('standards.assignmentAdd') }).click();
  await expect(page.getByRole('list', { name: t('standards.assignmentTitle') })).toContainText(
    standard,
  );
  for (const [first, score] of Object.entries(scores)) {
    const name = `Test, ${first}`;
    await page.getByLabel(t('gradebook.scoreFor', { name })).fill(String(score));
    await page.getByLabel(t('gradebook.statusFor', { name })).selectOption('');
  }
  await page.getByRole('button', { name: t('gradebook.saveGrades') }).click();
  await expect(page.getByText(t('gradebook.gradesSaved'))).toBeVisible();
  await page.goto(gradebook);
}

const mathStudents = ['Ana', 'Ben', 'Cara', 'Dan', 'Eva', 'Fito'];
const steady = { Ana: 9, Ben: 9, Cara: 9, Dan: 9 };

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // 2.0 step 3.1 gate: two classes with confirmed grades show the expected bars and change; a
  // small class shows "too few"; a teacher is refused.
  test(`the school learning dashboard counts confirmed results, never names (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(300_000);
    const email = await signUp(page, locale, uniqueEmail('school'));
    await setPreviewOf(email, true);
    const today = new Date().toISOString().slice(0, 10);

    // Math 4: four students steady at 90%; Eva and Fito at 70% in two undated tests, then 10 in
    // a test due today. Before today: 4 of 6 demonstrated. Now: all 6.
    await classOf(page, locale, { name: 'Math 4', subject: 'Math', grade: '4' }, mathStudents);
    await gradedTest(page, locale, 'Fractions 1', null, { ...steady, Eva: 7, Fito: 7 });
    await gradedTest(page, locale, 'Fractions 2', null, { ...steady, Eva: 7, Fito: 7 });
    await gradedTest(page, locale, 'Fractions 3', today, { ...steady, Eva: 10, Fito: 10 });
    // Art 5: three students, one struggling: too few to show.
    await classOf(page, locale, { name: 'Art 5', subject: 'Art', grade: '5' }, [
      'Gus',
      'Hil',
      'Ivo',
    ]);
    await gradedTest(page, locale, 'Shapes 1', null, { Gus: 2, Hil: 9, Ivo: 9 });
    await gradedTest(page, locale, 'Shapes 2', null, { Gus: 2, Hil: 9, Ivo: 9 });

    // From the School page.
    await page.goto(`/${locale}/app/school`);
    await page.getByRole('link', { name: t('skills.schoolNav') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('skills.schoolTitle'));
    await expect(page.getByTestId('stat-students')).toContainText('9');
    await expect(page.getByTestId('stat-demonstrated')).toContainText(formatPercent(100, locale));

    // One standard: only Math 4 counts; compared with yesterday, +33 points.
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    await page.getByLabel(t('skills.schoolSince')).fill(yesterday);
    await page.getByRole('button', { name: t('skills.schoolApply') }).click();
    const skill = page.getByTestId('school-skill');
    await expect(skill).toHaveCount(1);
    await expect(skill).toContainText(standard);
    await expect(skill).toContainText(
      t('skills.barCount', { count: 6, level: t('skills.level_demonstrated') }),
    );
    await expect(skill.getByTestId('school-change')).toContainText('+33');
    await skill.getByText(t('skills.schoolByClass')).click();
    const rows = skill.getByTestId('school-class-row');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText('Art 5');
    await expect(rows.nth(0)).toContainText(t('skills.schoolTooFew'));
    await expect(rows.nth(1)).toContainText('Math 4');

    // Support needs: class names and the teacher, never a student's name.
    const needs = page.getByTestId('school-needs-row');
    await expect(needs).toHaveCount(2);
    await expect(needs.nth(0)).toContainText(t('skills.schoolTooFew'));
    await expect(page.locator('main')).not.toContainText('Gus');
    await expect(page.locator('main')).not.toContainText('Eva');
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`school-learning-${locale}.png`),
      fullPage: true,
    });

    // A filter by subject shows only Art 5, which is too small: no bar.
    await page.getByLabel(t('skills.schoolSubject')).selectOption('Art');
    await page.getByRole('button', { name: t('skills.schoolApply') }).click();
    await expect(page.getByTestId('school-needs-row')).toHaveCount(1);
    await expect(page.getByTestId('school-skill')).toContainText(t('skills.schoolTooFew'));

    // A teacher of the same school is refused.
    const colleague = await browser.newContext();
    const teacherPage = await colleague.newPage();
    const teacher = await signUp(teacherPage, locale, uniqueEmail('school-teacher'));
    await joinSchoolOf(teacher, email);
    // A session keeps the school it signed in to, so the teacher signs in again.
    await colleague.clearCookies();
    await skipTour(teacherPage);
    await logIn(teacherPage, locale, teacher);
    await continueHere(teacherPage, locale);
    await expect(teacherPage).toHaveURL(new RegExp(`/${locale}/app`));
    const refused = await teacherPage.goto(`/${locale}/app/school/learning`);
    expect(refused?.status()).toBe(404);
    await colleague.close();
  });
}
