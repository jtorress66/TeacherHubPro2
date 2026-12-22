import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { becomeOwner, makeSuperAdmin } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** The school the account with this email belongs to, found on Super admin → Users. */
async function schoolPathOf(page: Page, locale: Locale, email: string): Promise<string> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/super-admin/users?q=${encodeURIComponent(email)}`);
  const list = page.getByRole('list', { name: t('superAdmin.users') });
  await list.getByRole('listitem').filter({ hasText: email }).getByRole('link').click();
  await page.waitForURL(/\/schools\/[^/]+\/users\/[^/]+$/u);
  return new URL(page.url()).pathname.replace(/\/users\/[^/]+$/u, '');
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`every school starts with 2.0; only the owner turns it off and on for a school (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    const teacher = await (await browser.newContext()).newPage();
    const teacherEmail = await signUp(teacher, locale, uniqueEmail('pilot'));

    await becomeOwner(await signUp(page, locale, uniqueEmail('owner')));
    const schoolPath = await schoolPathOf(page, locale, teacherEmail);
    await page.goto(schoolPath);
    const preview = page.getByRole('region', { name: t('superAdmin.previewHeading') });
    // Every school starts with 2.0; the owner can turn it off for one school and on again.
    await expect(preview).toContainText(t('superAdmin.previewOn'));

    await preview.getByRole('button', { name: t('superAdmin.previewTurnOff') }).click();
    await expect(preview).toContainText(t('superAdmin.previewOff'));
    await expect(
      page.getByRole('cell', {
        name: t('activity.action_school_preview_turned_off'),
        exact: true,
      }),
    ).toBeVisible();
    expect(await axe(page)).toEqual([]);

    await preview.getByRole('button', { name: t('superAdmin.previewTurnOn') }).click();
    await expect(preview).toContainText(t('superAdmin.previewOn'));
    await expect(
      page.getByRole('cell', {
        name: t('activity.action_school_preview_turned_on'),
        exact: true,
      }),
    ).toBeVisible();

    // Another super admin sees whether it is on, but cannot change it.
    const partner = await (await browser.newContext()).newPage();
    await makeSuperAdmin(await signUp(partner, locale, uniqueEmail('partner')));
    await partner.goto(schoolPath);
    const seen = partner.getByRole('region', { name: t('superAdmin.previewHeading') });
    await expect(seen).toContainText(t('superAdmin.previewOn'));
    await expect(seen.getByRole('button')).toHaveCount(0);
  });
}
