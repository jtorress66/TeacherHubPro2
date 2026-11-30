import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { joinSchoolOf } from './database.ts';
import { continueHere, logIn, signUp, skipTour, uniqueEmail } from './helpers.ts';
import { addSchoolDay, daysFromToday, postAnnouncement } from './school-news-helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`the school and a teacher post news; the family sees it, gets the email and the calendar (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    const id = randomUUID().slice(0, 8);
    const family = `family+${id}@example.com`;
    const ownerEmail = await signUp(page, locale);

    // The owner's class, with Ana's family's address on the roster.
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
      buffer: Buffer.from(`First name,Last name,Parent email\nAna,Zayas,${family}\n`, 'utf8'),
    });
    await roster.getByRole('button', { name: t('students.import') }).click();
    await expect(page.getByRole('status')).toHaveText(t('students.imported', { count: 1 }));

    // Whoever runs the school posts to everyone, emailing the families, and adds a day off.
    const schoolTitle = `School news ${id}`;
    await page.getByRole('link', { name: t('schoolNews.navAnnouncements'), exact: true }).click();
    await postAnnouncement(page, locale, {
      title: schoolTitle,
      body: 'No school on Friday.\n\nSee you Monday.',
      email: true,
    });
    const dayOff = `Teacher day ${id}`;
    await addSchoolDay(page, locale, { kind: 'no_school', title: dayOff, date: daysFromToday(5) });

    // A teacher at the same school posts to their own class only, and only reads the calendar.
    const colleague = await browser.newContext();
    const teacherPage = await colleague.newPage();
    const teacherEmail = await signUp(teacherPage, locale, uniqueEmail('colleague'));
    await joinSchoolOf(teacherEmail, ownerEmail);
    // A session keeps the school it signed in to, so the colleague signs in again.
    await colleague.clearCookies();
    await skipTour(teacherPage);
    await logIn(teacherPage, locale, teacherEmail);
    await continueHere(teacherPage, locale);
    await expect(teacherPage).toHaveURL(new RegExp(`/${locale}/app`));
    await teacherPage.goto(`/${locale}/app/classes`);
    const teacherClass = teacherPage.getByRole('form', { name: t('classes.newClass') });
    await teacherClass.getByLabel(t('classes.name')).fill('Arte 3');
    await teacherClass.getByRole('button', { name: t('classes.create') }).click();
    await expect(teacherPage.getByRole('heading', { level: 1 })).toHaveText('Arte 3');
    await teacherPage.goto(`/${locale}/app/announcements`);
    const audience = teacherPage.getByLabel(t('schoolNews.audience'));
    await expect(audience.getByRole('option')).toHaveText(['Arte 3']);
    const classTitle = `Art news ${id}`;
    await postAnnouncement(teacherPage, locale, { title: classTitle, body: 'Bring an apron.' });
    await expect(
      teacherPage.getByTestId('announcement').filter({ hasText: schoolTitle }),
    ).toBeVisible();
    await teacherPage.goto(`/${locale}/app/school-calendar`);
    await expect(teacherPage.getByText(t('schoolNews.calendarReadOnly'))).toBeVisible();
    await expect(teacherPage.getByRole('form', { name: t('schoolNews.newEvent') })).toHaveCount(0);
    await expect(teacherPage.getByTestId('school-event').filter({ hasText: dayOff })).toBeVisible();

    // The dashboard shows the news.
    await page.goto(`/${locale}/app`);
    const news = page.getByRole('region', { name: t('schoolNews.dashboardHeading') });
    await expect(news).toContainText(schoolTitle);
    await expect(news).toContainText(dayOff);

    // The family's email arrives from the worker, in their language.
    await page.goto(`/${locale}/dev/mail`);
    await expect(async () => {
      await page.reload();
      await expect(
        page
          .getByRole('article')
          .filter({ hasText: `To ${family}` })
          .first(),
      ).toContainText(schoolTitle);
    }).toPass({ timeout: 60_000 });

    // Ana's family portal: the school's post and day off, never the other class's post.
    await page.goto(`${classPath}/portal-links`);
    await page
      .getByRole('button', { name: t('portalLinks.showLink') })
      .first()
      .click();
    const url = (await page.getByTestId('portal-link').first().getAttribute('href')) ?? '';
    const parent = await (await browser.newContext()).newPage();
    await parent.goto(url);
    const posts = parent.getByRole('region', { name: t('schoolNews.portalAnnouncements') });
    await expect(posts.getByTestId('announcement')).toHaveCount(1);
    await expect(posts).toContainText(schoolTitle);
    await expect(posts).toContainText('See you Monday.');
    const calendar = parent.getByRole('region', { name: t('schoolNews.portalCalendar') });
    await expect(calendar).toContainText(dayOff);

    // The phone calendar link serves the school's days.
    const subscribe = calendar.getByRole('link', { name: t('schoolNews.portalAddCalendar') });
    const webcal = (await subscribe.getAttribute('href')) ?? '';
    expect(webcal).toMatch(/^webcal:\/\//u);
    const ics = await parent.request.get(webcal.replace(/^webcal:/u, 'http:'));
    expect(ics.status()).toBe(200);
    expect(await ics.text()).toContain(
      `SUMMARY:${t('schoolNews.noSchoolEntry', { title: dayOff })}`,
    );
  });
}
