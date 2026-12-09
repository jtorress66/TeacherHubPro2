import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { endTrialOf } from './database.ts';
import { classWithStudents, signUp, studentLink } from './helpers.ts';

// Once a school's trial or plan ends, everything stops until it pays: the teacher's pages, their
// students' links and their families' portal. Only choosing a plan and the school's data remain.

const lockedPages = [
  'app',
  'app/classes',
  'app/gradebook',
  'app/assistant',
  'app/prep',
  'app/approvals',
  'app/invite',
  'app/school',
  'app/admin',
  'app/integrations',
];

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a school whose trial ended is closed to its teacher, students and families (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    const email = await signUp(page, locale);
    const classPath = await classWithStudents(page, locale);
    const link = await studentLink(page, locale, classPath, 'Ben Acosta');
    await page.goto(`${classPath}/portal-links`);
    await page
      .getByRole('button', { name: t('portalLinks.showLink') })
      .first()
      .click();
    const portalLink = (await page.getByTestId('portal-link').first().getAttribute('href')) ?? '';
    const student = await (await browser.newContext()).newPage();
    const family = await (await browser.newContext()).newPage();
    await student.goto(link);
    await expect(student.getByRole('heading', { level: 1 })).toContainText('Ben');
    await family.goto(portalLink);
    await expect(family.getByText(t('family.notFound'))).toHaveCount(0);

    await endTrialOf(email);

    // Every teacher page sends them to choose a plan, and the menu holds only Billing and Settings.
    for (const path of lockedPages) {
      await page.goto(`/${locale}/${path}`);
      await expect(page, path).toHaveURL(new RegExp(`/${locale}/app/billing$`));
    }
    await expect(page.getByText(t('billing.trialEnded'))).toBeVisible();
    const menu = page.getByRole('navigation', { name: t('app.name') });
    await expect(menu.getByRole('link')).toHaveText([t('nav.billing'), t('nav.settings')]);

    // Settings keeps only downloading and deleting the school's data.
    await page.goto(`/${locale}/app/settings`);
    await expect(page.getByTestId('plan-ended')).toContainText(t('settings.planEnded'));
    await expect(page.getByRole('heading', { name: t('schoolExport.title') })).toBeVisible();
    await expect(page.getByRole('heading', { name: t('schoolDeletion.title') })).toBeVisible();
    await expect(page.getByRole('heading', { name: t('settings.profile') })).toHaveCount(0);
    await page.getByRole('link', { name: t('settings.choosePlan') }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/app/billing$`));

    // Students and families are told the page is not available, and to contact the teacher.
    await student.reload();
    await expect(student.getByText(t('errors.plan_ended'))).toBeVisible();
    await family.reload();
    await expect(family.getByText(t('errors.plan_ended'))).toBeVisible();
  });
}
