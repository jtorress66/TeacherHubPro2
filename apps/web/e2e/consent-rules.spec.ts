import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { answerRequest } from './consent-helpers.ts';
import { classWithStudents, signUp, studentLink } from './helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a school that needs family consent first keeps a student link closed until the family approves (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    await signUp(page, locale);
    const classPath = await classWithStudents(page, locale);
    const link = await studentLink(page, locale, classPath, 'Ben Acosta');
    const student = await (await browser.newContext()).newPage();
    await student.goto(link);
    await expect(student.getByRole('heading', { level: 1 })).toContainText('Ben');

    // Whoever runs the school turns the rule on; both rules start off.
    await page.goto(`/${locale}/app/consent`);
    const rules = page.getByRole('form', { name: t('consent.rulesHeading') });
    const needConsent = rules.getByLabel(t('consent.rulesLinks'));
    await expect(needConsent).not.toBeChecked();
    await expect(rules.getByLabel(t('consent.rulesAi'))).toHaveValue('off');
    await needConsent.check();
    await rules.getByLabel(t('consent.rulesAi')).selectOption('opt_in');
    await rules.getByRole('button', { name: t('consent.rulesSave') }).click();
    await expect(rules.getByRole('status')).toHaveText(t('consent.rulesSaved'));

    // Ben's link now asks for his family's consent, and the teacher sees why.
    await student.reload();
    await expect(student.getByText(t('consent.studentBlocked'))).toBeVisible();
    await page.goto(`${classPath}/student-links`);
    await expect(page.getByTestId('link-waiting-consent')).toHaveCount(3);

    // The school asks with the ready-made wording, and Ben's family approves.
    await page.goto(`/${locale}/app/consent`);
    await page.getByRole('link', { name: t('consent.template_data_consent'), exact: true }).click();
    const form = page.getByRole('form', { name: t('consent.newRequest') });
    const title = t('consent.template_data_consent_title');
    await expect(form.getByLabel(t('consent.kind'))).toHaveValue('data_consent');
    await expect(form.getByLabel(t('consent.title'))).toHaveValue(title);
    await expect(form.getByLabel(t('consent.details'))).toHaveValue(
      t('consent.template_data_consent_details'),
    );
    await form.getByRole('button', { name: t('consent.post') }).click();
    await expect(form.getByRole('status')).toHaveText(t('consent.posted'));

    await page.goto(`${classPath}/portal-links`);
    await page
      .getByRole('button', { name: t('portalLinks.showLink') })
      .first()
      .click();
    const parent = await (await browser.newContext()).newPage();
    await parent.goto((await page.getByTestId('portal-link').first().getAttribute('href')) ?? '');
    await answerRequest(parent, locale, { title, name: 'María Acosta', approve: true });

    await student.reload();
    await expect(student.getByRole('heading', { level: 1 })).toContainText('Ben');
    await page.goto(`${classPath}/student-links`);
    await expect(page.getByTestId('link-waiting-consent')).toHaveCount(2);

    // Saved rules stay as chosen.
    await page.goto(`/${locale}/app/consent`);
    await expect(needConsent).toBeChecked();
    await expect(rules.getByLabel(t('consent.rulesAi'))).toHaveValue('opt_in');
  });
}
