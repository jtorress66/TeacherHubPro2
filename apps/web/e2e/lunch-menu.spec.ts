import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { joinSchoolOf } from './database.ts';
import { continueHere, logIn, signUp, skipTour, uniqueEmail } from './helpers.ts';
import { fillLunchWeek, lunchWeek } from './lunch-helpers.ts';
import { daysFromToday } from './school-news-helpers.ts';

const pdf = Buffer.from('%PDF-1.7\n% A month of lunches\n', 'utf8');

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`the school posts its lunch menu; teachers and families see it (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    const ownerEmail = await signUp(page, locale);
    const week = lunchWeek(t);

    // A class with one student, for the family's link.
    await page.getByRole('link', { name: t('nav.classes'), exact: true }).click();
    const newClass = page.getByRole('form', { name: t('classes.newClass') });
    await newClass.getByLabel(t('classes.name')).fill('Historia 6');
    await newClass.getByRole('button', { name: t('classes.create') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Historia 6');
    const classPath = new URL(page.url()).pathname;
    const roster = page.getByRole('form', { name: t('students.importTitle') });
    await roster.getByLabel(t('students.file')).setInputFiles({
      name: 'roster.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('First name,Last name\nAna,Zayas\n', 'utf8'),
    });
    await roster.getByRole('button', { name: t('students.import') }).click();
    await expect(page.getByRole('status')).toHaveText(t('students.imported', { count: 1 }));

    // This week's lunches, typed from the menu link.
    await page.getByRole('link', { name: t('lunchMenu.navLink'), exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('lunchMenu.title'));
    await fillLunchWeek(page, locale, week);

    // Next week starts as a copy of this one.
    // Both weeks have the same Copy button, so wait until the next week is the one on screen.
    const thisWeek = page.url();
    await page.getByRole('link', { name: t('lunchMenu.nextWeek') }).click();
    await expect(page).not.toHaveURL(thisWeek);
    await expect(page.locator('#menu-0')).toHaveValue('');
    await page.getByRole('button', { name: t('lunchMenu.copyLast') }).click();
    await expect(page.getByRole('status')).toHaveText(t('lunchMenu.copied'));
    await expect(page.locator('#menu-0')).toHaveValue(t('lunchMenu.sample1'));
    await expect(page.locator('#allergyNotes-1')).toHaveValue(t('lunchMenu.sampleAllergy'));

    // The month's menu as a PDF.
    const upload = page.getByRole('form', { name: t('lunchMenu.pdfHeading') });
    await upload.getByLabel(t('lunchMenu.pdfFile')).setInputFiles({
      name: 'menu.pdf',
      mimeType: 'application/pdf',
      buffer: pdf,
    });
    await upload.getByRole('button', { name: t('lunchMenu.upload') }).click();
    await expect(upload.getByRole('status')).toHaveText(t('lunchMenu.uploaded'));
    await page.reload();
    await expect(page.getByText(t('lunchMenu.pdfCurrent', { name: 'menu.pdf' }))).toBeVisible();
    const staffPdf = await page.request.get('/api/lunch-menu');
    expect(staffPdf.headers()['content-type']).toBe('application/pdf');

    // On a school day, the dashboard shows today's lunch.
    const weekday = (new Date(`${daysFromToday(0)}T12:00:00Z`).getUTCDay() + 6) % 7;
    if (weekday < 5) {
      await page.goto(`/${locale}/app`);
      await expect(page.getByTestId('today-lunch')).toContainText(week[weekday]?.[0] ?? '');
    }

    // A teacher sees the menu but cannot change it.
    const colleague = await browser.newContext();
    const teacherPage = await colleague.newPage();
    const teacherEmail = await signUp(teacherPage, locale, uniqueEmail('colleague'));
    await joinSchoolOf(teacherEmail, ownerEmail);
    await colleague.clearCookies();
    await skipTour(teacherPage);
    await logIn(teacherPage, locale, teacherEmail);
    await continueHere(teacherPage, locale);
    await expect(teacherPage).toHaveURL(new RegExp(`/${locale}/app`));
    await teacherPage.goto(`/${locale}/app/lunch-menu`);
    await expect(teacherPage.getByText(t('lunchMenu.readOnly'))).toBeVisible();
    await expect(teacherPage.getByRole('form', { name: t('lunchMenu.save') })).toHaveCount(0);
    await expect(teacherPage.getByTestId('lunch').first()).toContainText(t('lunchMenu.sample1'));
    await colleague.close();

    // Ana's family sees the lunches with their allergy notes, and the PDF.
    await page.goto(`${classPath}/portal-links`);
    await page
      .getByRole('button', { name: t('portalLinks.showLink') })
      .first()
      .click();
    const url = (await page.getByTestId('portal-link').first().getAttribute('href')) ?? '';
    const parent = await (await browser.newContext()).newPage();
    await parent.goto(url);
    const lunch = parent.getByRole('region', { name: t('lunchMenu.portalHeading') });
    await expect(lunch).toContainText(t('lunchMenu.sample1'));
    await expect(lunch).toContainText(
      t('lunchMenu.allergyLabel', { notes: t('lunchMenu.sampleAllergy') }),
    );
    // This week and next week: ten school days.
    await expect(lunch.getByTestId('lunch')).toHaveCount(10);
    const familyPdf = lunch.getByRole('link', { name: t('lunchMenu.portalPdf') });
    const response = await parent.request.get((await familyPdf.getAttribute('href')) ?? '');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('application/pdf');
    await parent.context().close();
  });
}
