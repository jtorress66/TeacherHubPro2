import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { fillApplication, openApplications, setApplicationStatus } from './admission-helpers.ts';
import { classWithStudents, signUp } from './helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`the school enrolls an accepted child into a class, then deletes the application (${locale})`, async ({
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
    await signUp(page, locale);
    const classPath = await classWithStudents(page, locale);
    const link = await openApplications(page, locale);
    const visitor = await (await browser.newContext()).newPage();
    await fillApplication(visitor, locale, link, family);
    // The family is told how long the school keeps an application.
    await visitor.goto(link);
    await expect(visitor.getByText(t('admissions.retention'))).toBeVisible();
    await visitor.context().close();

    const guardian = `${family.guardianFirst} ${family.guardianLast}`;
    await page.goto(`/${locale}/app/applications`);
    await page.getByRole('link', { name: t('admissions.openLabel', { name: guardian }) }).click();
    const enroll = page.getByRole('region', { name: t('admissions.enrollHeading') });
    await expect(enroll).toContainText(t('admissions.enrollNeedsAccepted'));

    // Once accepted, the child can join a class.
    await setApplicationStatus(page, locale, 'accepted', family.staffNote);
    await page.reload();
    const form = page.getByRole('form', { name: t('admissions.enrollHeading') });
    await form.getByRole('button', { name: t('admissions.enroll') }).click();
    await expect(form.getByRole('alert')).toHaveText(t('admissions.enrollNone'));
    await form
      .getByLabel(t('admissions.enrollClass', { name: `${family.childFirst} ${family.childLast}` }))
      .selectOption({ label: 'Historia 6' });
    await form.getByRole('button', { name: t('admissions.enroll') }).click();
    await expect(enroll.getByRole('status')).toContainText(
      t('admissions.enrolledOn', { date: '' }).trim().split(' ')[0] ?? '',
    );
    await expect(page.getByRole('form', { name: t('admissions.enrollHeading') })).toHaveCount(0);
    // The parents are saved as contacts, but the office confirms who may pick up.
    await expect(enroll).toContainText(t('admissions.enrolledPickup'));

    // The child is on the class roster now.
    await page.goto(classPath);
    await expect(page.getByRole('main')).toContainText(family.childLast);

    // The list marks it enrolled; the school can delete it.
    await page.goto(`/${locale}/app/applications`);
    await expect(page.getByTestId('application').first()).toContainText(
      t('admissions.enrolledBadge'),
    );
    await page.getByRole('link', { name: t('admissions.openLabel', { name: guardian }) }).click();
    await page
      .getByRole('button', { name: t('admissions.deleteLabel', { name: guardian }) })
      .click();
    await expect(page.getByRole('status').first()).toHaveText(t('admissions.deleted'));
    await expect(page.getByTestId('application')).toHaveCount(0);
  });
}
