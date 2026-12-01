import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { openApplications } from './admission-helpers.ts';
import { signUp } from './helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`the online application thanks families in their language and shows the school's message (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    await signUp(page, locale);
    const link = await openApplications(page, locale);
    const form = page.getByRole('form', { name: t('admissions.setupHeading') });
    await form.getByLabel(t('admissions.welcome')).fill('Tours every Tuesday at 9.');
    await form.getByLabel(t('admissions.welcomeEs')).fill('Visitas todos los martes a las 9.');
    await form.getByRole('button', { name: t('admissions.save') }).click();
    await expect(form.getByRole('status')).toHaveText(t('admissions.saved'));
    const school = ((await page.getByTestId('school-name').first().textContent()) ?? '').trim();

    const family = await (await browser.newContext()).newPage();
    const expectations = [
      ['en', 'Tours every Tuesday at 9.'],
      ['es', 'Visitas todos los martes a las 9.'],
      // Other languages see the English message, with the thank-you in their own language.
      ['fr', 'Tours every Tuesday at 9.'],
    ] as const;
    for (const [language, message] of expectations) {
      await family.goto(link.replace(`/${locale}/apply/`, `/${language}/apply/`));
      await expect(family.getByTestId('application-thanks')).toHaveText(
        createTranslator(language)('admissions.thanks', { school }),
      );
      await expect(family.getByTestId('application-welcome')).toHaveText(message);
    }
    await family.context().close();
  });
}
