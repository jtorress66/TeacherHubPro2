import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { checkInUnsubscribeToken, isOptedOut, resetSuperAdmins } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a super admin turns the automatic emails on and off on the Leads page (${locale})`, async ({
    page,
  }) => {
    await resetSuperAdmins();
    const rootEmail = await signUp(page, locale, uniqueEmail('root'));
    await page.goto(`/${locale}/setup`);
    const setup = page.getByRole('form', { name: t('passwords.setupTitle') });
    await setup.getByLabel(t('auth.email')).fill(rootEmail);
    await setup.getByLabel(t('passwords.setupKey')).fill('e2e-super-admin-setup-key');
    await setup.getByRole('button', { name: t('passwords.setupButton') }).click();
    await expect(page.getByRole('status')).toContainText(rootEmail);

    await page.goto(`/${locale}/app/super-admin/leads`);
    const heading = (state: 'switchOn' | 'switchOff') =>
      page.getByRole('heading', {
        name: `${t('followUps.switchTitle')}: ${t(`followUps.${state}`)}`,
      });
    // Off until a super admin turns it on.
    await expect(heading('switchOff')).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await page.getByRole('button', { name: t('followUps.turnOn') }).click();
    await expect(heading('switchOn')).toBeVisible();
    // Off again, so other tests' accounts get no emails.
    await page.getByRole('button', { name: t('followUps.turnOff') }).click();
    await expect(heading('switchOff')).toBeVisible();
  });

  test(`a check-in email's unsubscribe link stops the check-ins after one click (${locale})`, async ({
    page,
  }) => {
    const email = await signUp(page, locale, uniqueEmail('unsubscribe'));
    const token = await checkInUnsubscribeToken(email);

    await page.goto(`/${locale}/unsubscribe?token=${encodeURIComponent(token)}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t('followUps.unsubscribeTitle'),
    );
    // Opening the link alone changes nothing; the button does.
    expect(await isOptedOut(email)).toBe(false);
    expect(await axe(page)).toEqual([]);
    await page.getByRole('button', { name: t('followUps.unsubscribeButton') }).click();
    await expect(page.getByRole('status')).toHaveText(t('followUps.unsubscribeDone'));
    expect(await isOptedOut(email)).toBe(true);

    await page.goto(`/${locale}/unsubscribe?token=made-up`);
    await page.getByRole('button', { name: t('followUps.unsubscribeButton') }).click();
    await expect(page.getByRole('main').getByRole('alert')).toHaveText(
      t('followUps.unsubscribeInvalid'),
    );
  });
}
