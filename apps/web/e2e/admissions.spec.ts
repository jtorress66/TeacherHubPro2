import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { fillApplication, openApplications, setApplicationStatus } from './admission-helpers.ts';
import { joinSchoolOf } from './database.ts';
import { continueHere, logIn, signUp, skipTour, uniqueEmail } from './helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a family applies online and the school reviews the application (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    const id = randomUUID().slice(0, 6);
    const family = {
      guardianFirst: 'María',
      guardianLast: `Rivera ${id}`,
      email: `maria+${id}@example.com`,
      street: 'Calle Luna 12',
      city: 'San Juan',
      region: 'PR',
      postalCode: '00901',
      country: 'Puerto Rico',
      childFirst: 'Luna',
      childLast: `Rivera ${id}`,
      staffNote: 'Tour on Tuesday',
    };
    const ownerEmail = await signUp(page, locale);
    const link = await openApplications(page, locale);
    const school = await schoolName(page);
    expect(link).toMatch(new RegExp(`/${locale}/apply/[A-Za-z0-9_-]{16,}$`, 'u'));

    // A family opens the link in another browser. A form with gaps says what to fix.
    const visitor = await (await browser.newContext()).newPage();
    await visitor.goto(link);
    await expect(visitor.getByRole('heading', { level: 1 })).toHaveText(t('admissions.formTitle'));
    await expect(visitor.getByTestId('application-school')).toHaveText(school);
    expect(
      await new AxeBuilder({ page: visitor }).withTags(['wcag2a', 'wcag2aa']).analyze(),
    ).toMatchObject({ violations: [] });
    await visitor.getByRole('button', { name: t('admissions.submit') }).click();
    await expect(visitor.locator('[id="guardian1.firstName-error"]')).toBeVisible();

    // Then they fill it in properly and send it.
    await fillApplication(visitor, locale, link, family);

    // The family and the school are told by email; neither email has the child's details.
    await page.goto(`/${locale}/dev/mail`);
    const mails = page.getByRole('article');
    await expect(mails.filter({ hasText: `To ${family.email}` }).first()).toBeVisible();
    const notice = mails.filter({ hasText: `To ${ownerEmail}` }).first();
    await expect(notice).toBeVisible();
    await expect(notice).not.toContainText(family.childLast);

    // The dashboard counts it; the school opens it and moves it along.
    await page.goto(`/${locale}/app`);
    await expect(page.getByTestId('new-applications')).toContainText(
      t('admissions.newCount', { count: 1 }),
    );
    await page.goto(`/${locale}/app/applications`);
    await page
      .getByRole('link', {
        name: t('admissions.openLabel', { name: `${family.guardianFirst} ${family.guardianLast}` }),
      })
      .click();
    await expect(page.getByTestId('applicant')).toContainText(`Luna Rivera ${id}`);
    await setApplicationStatus(page, locale, 'accepted', family.staffNote);
    await page.goto(`/${locale}/app/applications`);
    await expect(page.getByTestId('application').first()).toContainText(
      t('admissions.status_accepted'),
    );

    // A teacher at the school never sees applications.
    const colleague = await browser.newContext();
    const teacherPage = await colleague.newPage();
    const teacherEmail = await signUp(teacherPage, locale, uniqueEmail('colleague'));
    await joinSchoolOf(teacherEmail, ownerEmail);
    await colleague.clearCookies();
    await skipTour(teacherPage);
    await logIn(teacherPage, locale, teacherEmail);
    await continueHere(teacherPage, locale);
    await expect(teacherPage).toHaveURL(new RegExp(`/${locale}/app`));
    await expect(
      teacherPage.getByRole('link', {
        name: t('admissions.navLink'),
        exact: true,
        includeHidden: true,
      }),
    ).toHaveCount(0);
    const blocked = await teacherPage.goto(`/${locale}/app/applications`);
    expect(blocked?.status()).toBe(404);
    await colleague.close();
  });
}

/** The school's name as the app shows it in its menu. */
async function schoolName(page: Page): Promise<string> {
  return ((await page.getByTestId('school-name').first().textContent()) ?? '').trim();
}
