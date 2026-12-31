import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, locales, type Locale } from '@thp/i18n';
import { recordImage, type HomeRecordId } from '../../src/server/home-learning.ts';
import { signUp } from '../helpers.ts';
import { windowFor } from './tour-kit.ts';
import { reveal, takesChapter } from './tour-state.ts';

// Retakes the homeschool page's three screens: a made-up family with two children. Runs with the
// tour (`pnpm tour:capture`), or alone with `TOUR_CHAPTERS=home-records`.

const publicDir = fileURLToPath(new URL('../../public', import.meta.url));
const chosen = (process.env.TOUR_LOCALES ?? '').split(/[\s,]+/u).filter(Boolean);

async function save(page: Page, locale: Locale, id: HomeRecordId) {
  await page.waitForLoadState('networkidle');
  await page.mouse.move(0, 0);
  // The family's own name for their school, not the test account's.
  await page.getByTestId('school-name').evaluate((element, name) => {
    element.textContent = name;
  }, createTranslator(locale)('homeLearning.schoolName'));
  const path = join(publicDir, recordImage(locale, id));
  mkdirSync(dirname(path), { recursive: true });
  await page.screenshot({ path, type: 'jpeg', quality: 80, scale: 'css', animations: 'disabled' });
}

/** A class with these children, made from a roster file. Returns its page's path. */
async function homeClass(page: Page, locale: Locale, name: string, children: readonly string[]) {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/classes`);
  const form = page.getByRole('form', { name: t('classes.newClass') });
  await form.getByLabel(t('classes.name')).fill(name);
  await form.getByRole('button', { name: t('classes.create') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  const roster = page.getByRole('form', { name: t('students.importTitle') });
  await roster.getByLabel(t('students.file')).setInputFiles({
    name: 'roster.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      ['First name,Last name', ...children.map((child) => `${child},Torres`)].join('\n'),
      'utf8',
    ),
  });
  await roster.getByRole('button', { name: t('students.import') }).click();
  await expect(page.getByRole('status')).toHaveText(
    t('students.imported', { count: children.length }),
  );
  return new URL(page.url()).pathname;
}

/** The ten school days before today, newest first. */
function schoolDays(): string[] {
  const days: string[] = [];
  for (let back = 1; days.length < 10; back += 1) {
    const day = new Date(Date.now() - back * 86_400_000);
    if (![0, 6].includes(day.getUTCDay())) days.push(day.toISOString().slice(0, 10));
  }
  return days;
}

for (const locale of locales.filter((l) => chosen.length === 0 || chosen.includes(l))) {
  if (!takesChapter('home-records')) continue;
  test(`homeschool records (${locale})`, async ({ browser }) => {
    test.setTimeout(5 * 60_000);
    const t = createTranslator(locale);
    const context = await windowFor(browser, locale, 'desktop');
    const page = await context.newPage();
    await signUp(page, locale, `home.family+${randomUUID().slice(0, 8)}@school.edu`);

    const both = await homeClass(page, locale, t('homeLearning.className'), ['Sofía', 'Daniel']);
    for (const [index, date] of schoolDays().entries()) {
      await page.goto(`${both}/attendance?date=${date}`);
      if (index === 3) {
        await page
          .getByRole('group', { name: /Sofía/u })
          .getByLabel(t('attendance.status_excused'))
          .check();
      }
      await page.getByRole('button', { name: t('attendance.submit'), exact: true }).click();
      await expect(page.getByTestId('day-status')).toHaveText(t('attendance.dayStatus_submitted'));
    }
    await page.goto(`${both}/attendance/report`);
    await expect(page.getByTestId('report-row')).toHaveCount(2);
    await reveal(page.getByRole('heading', { level: 1 }));
    await save(page, locale, 'attendance');

    const science = await homeClass(page, locale, t('homeLearning.course2'), ['Daniel']);
    await page.goto(`${science}/gradebook`);
    await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
    await expect(page.getByTestId('total-weight')).toBeVisible();
    for (const [title, category, score] of [
      [t('homeLearning.b1'), 'standard_homework', 92],
      [t('homeLearning.b2'), 'standard_homework', 88],
      [t('homeLearning.b3'), 'standard_test', 95],
    ] as const) {
      const form = page.getByRole('form', { name: t('gradebook.newAssignment') });
      await form.getByLabel(t('gradebook.assignmentTitle')).fill(title);
      await form
        .getByLabel(t('gradebook.category'), { exact: true })
        .selectOption({ label: t(`gradebook.${category}`) });
      await form.getByLabel(t('gradebook.points')).fill('100');
      await form.getByRole('button', { name: t('gradebook.createAssignment') }).click();
      await page.getByRole('link', { name: title, exact: true }).click();
      await page
        .getByLabel(t('gradebook.scoreFor', { name: 'Torres, Daniel' }))
        .fill(String(score));
      await page.getByRole('button', { name: t('gradebook.saveGrades') }).click();
      await expect(page.getByRole('status')).toHaveText(t('gradebook.gradesSaved'));
      await page.goto(`${science}/gradebook`);
    }
    await reveal(page.getByRole('heading', { level: 1 }));
    await save(page, locale, 'grades');

    await page.goto(`${science}/report-cards`);
    const card = page.getByTestId('report-card');
    await card
      .getByLabel(t('reportCards.commentFor', { name: 'Daniel Torres' }))
      .fill(t('homeLearning.comment'));
    await card.getByRole('button', { name: t('reportCards.saveComment') }).click();
    await expect(card.getByRole('status')).toHaveText(t('reportCards.commentSaved'));
    await page.reload();
    await reveal(page.getByRole('heading', { level: 1 }));
    await save(page, locale, 'report');
    await context.close();
  });
}
