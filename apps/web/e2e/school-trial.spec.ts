import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { becomeOwner, endTrialOf, makeSuperAdmin } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** A message's text before its date, so a test can tell "ends on" from "ended on". */
const beforeDate = (message: string) => message.split('{date}')[0]?.trim() ?? message;

/** The school the account with this email belongs to, found on Super admin → Users. */
async function schoolPathOf(page: Page, locale: Locale, email: string): Promise<string> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/super-admin/users?q=${encodeURIComponent(email)}`);
  const list = page.getByRole('list', { name: t('superAdmin.users') });
  await list.getByRole('listitem').filter({ hasText: email }).getByRole('link').click();
  await page.waitForURL(/\/schools\/[^/]+\/users\/[^/]+$/u);
  const path = new URL(page.url()).pathname;
  return path.replace(/\/users\/[^/]+$/u, '');
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`only the owner ends a school's trial now and gives it more days (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    // A teacher, such as an app reviewer, on their 7-day trial.
    const teacher = await (await browser.newContext()).newPage();
    const teacherEmail = await signUp(teacher, locale, uniqueEmail('reviewer'));

    await becomeOwner(await signUp(page, locale, uniqueEmail('owner')));
    const schoolPath = await schoolPathOf(page, locale, teacherEmail);
    await page.goto(schoolPath);
    const trial = page.getByRole('region', { name: t('superAdmin.trialHeading') });
    await expect(trial).toContainText(beforeDate(t('superAdmin.trialEnds')));

    // The owner ends it now, after confirming, and the teacher is sent to choose a plan.
    page.once('dialog', (dialog) => {
      expect(dialog.message()).toBe(t('superAdmin.endTrialConfirm'));
      void dialog.accept();
    });
    const end = trial.getByRole('form', { name: t('superAdmin.endTrial') });
    await end.getByRole('button', { name: t('superAdmin.endTrial') }).click();
    await expect(trial).toContainText(beforeDate(t('superAdmin.trialEnded')));
    await expect(trial.getByRole('form', { name: t('superAdmin.endTrial') })).toHaveCount(0);
    await expect(
      page.getByRole('cell', { name: t('activity.action_school_trial_ended') }),
    ).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await teacher.goto(`/${locale}/app`);
    await expect(teacher).toHaveURL(new RegExp(`/${locale}/app/billing`));

    // More days undo it.
    const form = trial.getByRole('form', { name: t('superAdmin.extendTrial') });
    await form.getByLabel(t('superAdmin.trialDays')).fill('91');
    await form.getByRole('button', { name: t('superAdmin.extendTrial') }).click();
    await expect(form.getByLabel(t('superAdmin.trialDays'))).toHaveAccessibleDescription(/90/u);
    await form.getByLabel(t('superAdmin.trialDays')).fill('30');
    await form.getByRole('button', { name: t('superAdmin.extendTrial') }).click();
    await expect(form.getByRole('status')).toHaveText(t('superAdmin.trialExtended'));
    await teacher.goto(`/${locale}/app`);
    await expect(teacher.getByTestId('plan-badge')).toHaveText(
      t('dashboard.trialDaysLeft', { days: 30 }),
    );

    // Another super admin sees the trial but cannot change it or delete the school.
    const partner = await (await browser.newContext()).newPage();
    await makeSuperAdmin(await signUp(partner, locale, uniqueEmail('partner')));
    await partner.goto(schoolPath);
    await expect(partner.getByText(t('superAdmin.ownerOnlyControls'))).toBeVisible();
    await expect(partner.getByRole('form', { name: t('superAdmin.extendTrial') })).toHaveCount(0);
    await expect(partner.getByRole('form', { name: t('superAdmin.endTrial') })).toHaveCount(0);
    await expect(partner.getByRole('button', { name: t('superAdmin.deleteSchool') })).toHaveCount(
      0,
    );
  });

  test(`the owner deletes a school whose trial ended, with all its data (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    const teacher = await (await browser.newContext()).newPage();
    const teacherEmail = await signUp(teacher, locale, uniqueEmail('gone'));
    await endTrialOf(teacherEmail);

    await becomeOwner(await signUp(page, locale, uniqueEmail('owner')));
    const schoolPath = await schoolPathOf(page, locale, teacherEmail);
    const schoolId = schoolPath.split('/').at(-1) ?? '';

    // It is listed among the schools whose trial or plan ended.
    await page.goto(`/${locale}/app/super-admin/schools`);
    await page.getByRole('link', { name: t('superAdmin.filterClosed') }).click();
    const closed = page.getByRole('list', { name: t('superAdmin.schools') });
    await expect(closed.locator(`a[href$="/${schoolId}"]`)).toBeVisible();
    await expect(closed.getByTestId('school-closed').first()).toHaveText(
      t('superAdmin.filterClosed'),
    );

    await page.goto(schoolPath);
    const schoolName = (await page.getByRole('heading', { level: 1 }).textContent()) ?? '';
    const erase = page.getByRole('form', { name: t('superAdmin.eraseHeading') });
    const nameField = erase.getByLabel(t('schoolDeletion.confirmLabel', { school: schoolName }));
    await nameField.fill('Not the name');
    await erase.getByRole('button', { name: t('superAdmin.eraseButton') }).click();
    await expect(nameField).toHaveAccessibleDescription(t('errors.name_mismatch'));
    expect(await axe(page)).toEqual([]);

    await nameField.fill(schoolName);
    await erase.getByRole('button', { name: t('superAdmin.eraseButton') }).click();
    await expect(page.getByRole('status')).toHaveText(t('superAdmin.erased'));
    await expect(page.locator(`a[href$="/${schoolId}"]`)).toHaveCount(0);

    // The teacher's account went with it.
    await teacher.goto(`/${locale}/app`);
    await expect(teacher).toHaveURL(new RegExp(`/${locale}/login`));
  });
}
