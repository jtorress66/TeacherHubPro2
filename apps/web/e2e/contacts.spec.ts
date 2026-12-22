import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp, studentTab } from './helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a teacher keeps a student's contacts; the office prints pickup and the family checks them (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    await signUp(page, locale);
    const classPath = await classWithStudents(page, locale);

    // Ben's page has a Contacts card.
    await page.getByRole('link', { name: 'Acosta', exact: true }).click();
    await studentTab(page, locale, 'skills.tabWork');
    const form = page.getByRole('form', { name: t('contacts.heading') });
    const field = (name: string) => form.locator(`[name="${name}"]`);
    await field('guardians.0.name').fill('María Acosta');
    await field('guardians.0.relationship').selectOption('mother');
    await field('guardians.0.cellPhone').fill('787-555-0100');
    await field('guardians.1.name').fill('Pedro Acosta');
    await field('guardians.1.email').fill('pedro@example.com');
    await field('guardians.1.canPickUp').uncheck();
    await field('emergency.0.name').fill('Rosa Díaz');
    await field('emergency.0.relationship').selectOption('grandparent');
    await field('emergency.0.phone').fill('call her');
    await form.getByRole('button', { name: t('contacts.save') }).click();
    await expect(page.locator('[id="emergency.0.phone-error"]')).toBeVisible();

    await page
      .getByRole('form', { name: t('contacts.heading') })
      .locator('[name="emergency.0.phone"]')
      .fill('787-555-0199');
    await page
      .getByRole('form', { name: t('contacts.heading') })
      .getByRole('button', { name: t('contacts.save') })
      .click();
    await expect(page.getByRole('status').filter({ hasText: t('contacts.saved') })).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole('form', { name: t('contacts.heading') }).locator('[name="guardians.0.name"]'),
    ).toHaveValue('María Acosta');

    // The office's pickup list: only María may pick Ben up.
    await page.goto(classPath);
    await page.getByRole('link', { name: t('contacts.pickupLink') }).click();
    const sheet = page.getByTestId('pickup-list');
    const ben = sheet.getByRole('row', { name: /Acosta, Ben/u });
    await expect(ben).toContainText('María Acosta');
    await expect(ben).not.toContainText('Pedro Acosta');
    await expect(ben).toContainText('787-555-0199');
    await expect(sheet.getByRole('row', { name: /Zayas, Ana/u })).toContainText(
      t('contacts.notSet'),
    );
    expect(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).toMatchObject({
      violations: [],
    });

    // Ben's family sees the contacts, with numbers and emails partly hidden.
    await page.goto(`${classPath}/portal-links`);
    await page
      .getByRole('button', { name: t('portalLinks.showLink') })
      .first()
      .click();
    const url = (await page.getByTestId('portal-link').first().getAttribute('href')) ?? '';
    const family = await (await browser.newContext()).newPage();
    await family.goto(url);
    const shown = family.getByTestId('family-contacts');
    await expect(shown).toContainText('María Acosta');
    await expect(shown).toContainText('•••0100');
    await expect(shown).toContainText('p•••@example.com');
    await expect(shown).not.toContainText('555-0100');
    await expect(family.getByRole('link', { name: t('contacts.familyHint') })).toBeVisible();
    await family.context().close();
  });
}
