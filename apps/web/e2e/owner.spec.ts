import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { becomeOwner, e2eOwnerEmail, makeSchoolAdmin, makeSuperAdmin } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

/** Opens a user's page from Super admin → Users, found by email. */
async function openUser(page: Page, locale: Locale, email: string) {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/super-admin/users?q=${encodeURIComponent(email)}`);
  const list = page.getByRole('list', { name: t('superAdmin.users') });
  await list.getByRole('listitem').filter({ hasText: email }).getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

const menu = [
  '',
  'assistant',
  'blog',
  'seo',
  'schools',
  'users',
  'import',
  'blocked-domains',
  'leads',
  'library',
  'impact',
];

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`only the owner makes super admins, and no one else changes the owner (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    await becomeOwner(await signUp(page, locale, uniqueEmail('owner')));
    const partner = await (await browser.newContext()).newPage();
    await makeSuperAdmin(await signUp(partner, locale, uniqueEmail('partner')));
    const teacher = await signUp(
      await (await browser.newContext()).newPage(),
      locale,
      uniqueEmail('teacher'),
    );

    // The owner may make the teacher a super admin, and is marked as the owner.
    await openUser(page, locale, teacher);
    const ownerRoles = page.getByLabel(t('admin.role'));
    await expect(
      ownerRoles.locator('option', { hasText: t('admin.role_super_admin') }),
    ).toHaveCount(1);
    await page.goto(`/${locale}/app/super-admin/users?q=${encodeURIComponent(e2eOwnerEmail)}`);
    await expect(
      page
        .getByRole('list', { name: t('superAdmin.users') })
        .getByRole('listitem')
        .first(),
    ).toContainText(t('superAdmin.owner'));

    // Another super admin may not, and cannot edit the owner's account.
    await openUser(partner, locale, teacher);
    const partnerRoles = partner.getByLabel(t('admin.role'));
    await expect(
      partnerRoles.locator('option', { hasText: t('admin.role_school_admin') }),
    ).toHaveCount(1);
    await expect(
      partnerRoles.locator('option', { hasText: t('admin.role_super_admin') }),
    ).toHaveCount(0);
    await openUser(partner, locale, e2eOwnerEmail);
    await expect(partner.getByText(t('superAdmin.ownerOnly'))).toBeVisible();
    await expect(partner.getByLabel(t('admin.role'))).toHaveCount(0);
  });

  test(`a school admin or teacher cannot open any super admin page (${locale})`, async ({
    page,
  }) => {
    // A teacher first, then the same person as their school's admin.
    const email = await signUp(page, locale, uniqueEmail('principal'));
    for (const promote of [false, true]) {
      if (promote) await makeSchoolAdmin(email);
      for (const path of menu) {
        const response = await page.goto(
          `/${locale}/app/super-admin${path === '' ? '' : `/${path}`}`,
        );
        expect(response?.status(), `${String(promote)} ${path}`).toBe(404);
      }
    }
  });
}
