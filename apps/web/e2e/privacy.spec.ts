import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { joinSchoolOf, makeSchoolAdmin, setPreviewOf } from './database.ts';
import {
  classWithStudents,
  continueHere,
  logIn,
  signUp,
  skipTour,
  uniqueEmail,
} from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** A colleague who joined the owner's school, signed in to it in a new browser context. */
async function colleagueOf(page: Page, locale: Locale, ownerEmail: string, prefix: string) {
  const context = await page.context().browser()?.newContext();
  if (context === undefined) throw new Error('no browser');
  const other = await context.newPage();
  const email = await signUp(other, locale, uniqueEmail(prefix));
  await joinSchoolOf(email, ownerEmail);
  return { context, page: other, email };
}

/** Signs the colleague in again, so their session holds the school and role they now have. */
async function signInAgain(page: Page, locale: Locale, email: string) {
  await page.context().clearCookies();
  await skipTour(page);
  await logIn(page, locale, email);
  await continueHere(page, locale);
  await expect(page).toHaveURL(new RegExp(`/${locale}/app`));
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // 2.0 step 3.3 gate: an admin makes a colleague principal; the principal views the learning
  // dashboard and the privacy center but not the school's settings; a student record opened twice
  // is logged once; consents show as counts; the retention table comes from the app's rules.
  test(`the privacy center, the access log and the principal role (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const email = await signUp(page, locale, uniqueEmail('privacy'));
    await setPreviewOf(email, true);
    const classPath = await classWithStudents(page, locale);

    // The teacher opens Ana's record twice: the access log keeps it once.
    await page.goto(classPath);
    await page.getByRole('link', { name: 'Zayas', exact: true }).click();
    await expect(page).toHaveURL(/\/students\/[^/]+$/u);
    const anaPath = new URL(page.url()).pathname;
    await page.reload();

    // The school asks its families for consent.
    await page.goto(`/${locale}/app/consent`);
    await page.getByRole('link', { name: t('consent.template_data_consent'), exact: true }).click();
    const ask = page.getByRole('form', { name: t('consent.newRequest') });
    await ask.getByRole('button', { name: t('consent.post') }).click();
    await expect(ask.getByRole('status')).toHaveText(t('consent.posted'));

    // An admin makes a colleague the principal.
    const admin = await colleagueOf(page, locale, email, 'privacy-admin');
    await makeSchoolAdmin(admin.email);
    const principal = await colleagueOf(page, locale, email, 'privacy-principal');
    await signInAgain(admin.page, locale, admin.email);
    await admin.page.getByRole('link', { name: t('nav.schoolUsers'), exact: true }).click();
    const row = admin.page
      .getByRole('table', { name: t('admin.title') })
      .getByRole('row')
      .filter({ hasText: principal.email });
    await row.getByRole('combobox').selectOption('principal');
    await row.getByRole('button', { name: t('admin.saveRole') }).click();
    await expect(row).toContainText(t('admin.roleSaved'));
    await admin.context.close();

    // The principal finds the privacy center and the learning dashboard in the menu.
    const p = principal.page;
    await signInAgain(p, locale, principal.email);
    await p.getByRole('link', { name: t('skills.schoolNav'), exact: true }).click();
    await expect(p.getByRole('heading', { level: 1 })).toHaveText(t('skills.schoolTitle'));
    await p.getByRole('link', { name: t('skills.privacyNav'), exact: true }).click();
    await expect(p.getByRole('heading', { level: 1 })).toHaveText(t('skills.privacyNav'));
    await expect(p.getByTestId('privacy-view-only')).toHaveText(t('skills.privacyViewOnly'));
    await expect(p.getByText(t('skills.privacyStep2'))).toBeVisible();

    // One access-log entry: the teacher, Ana, her class and the record.
    const log = p.getByTestId('access-log');
    await expect(log.getByRole('row')).toHaveCount(2);
    await expect(log).toContainText('Ana López');
    await expect(log).toContainText('Ana Zayas');
    await expect(log).toContainText('Historia 6');
    await expect(log).toContainText(t('skills.privacyRecord_student_record'));

    // The consent request, as counts: the three families still waiting, and no way to open it.
    const consent = p.getByTestId('consent-overview');
    await expect(consent).toHaveCount(1);
    await expect(consent).toContainText(t('consent.template_data_consent_title'));
    await expect(consent.first()).toContainText(t('skills.privacyConsentWaiting', { count: 3 }));
    await expect(consent.getByRole('link', { name: t('skills.privacyConsentOpen') })).toHaveCount(
      0,
    );

    // How long data is kept, from the app's own rules.
    const retention = p.getByTestId('retention');
    await expect(retention.getByRole('row')).toHaveCount(6);
    await expect(retention).toContainText(t('skills.privacyRetentionDays', { days: 365 }));
    await expect(retention).toContainText(t('skills.privacyRetentionDays', { days: 30 }));
    expect(await axe(p)).toEqual([]);
    await p.screenshot({ path: test.info().outputPath(`privacy-${locale}.png`), fullPage: true });

    // The principal changes nothing: no school users page, no school settings.
    await expect(p.getByRole('link', { name: t('nav.schoolUsers'), exact: true })).toHaveCount(0);
    for (const path of ['admin', 'school']) {
      const response = await p.goto(`/${locale}/app/${path}`);
      expect(response?.status()).toBe(404);
    }
    // ...and opens no student record outside their own classes.
    expect((await p.goto(anaPath))?.status()).toBe(404);
    await principal.context.close();

    // The teacher who runs the school opens the request and downloads the log.
    await page.goto(`/${locale}/app/privacy`);
    await expect(
      page
        .getByTestId('consent-overview')
        .getByRole('link', { name: t('skills.privacyConsentOpen') }),
    ).toHaveCount(1);
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: t('skills.privacyAccessDownload') }).click();
    const csv = await readFile(await (await download).path(), 'utf8');
    expect(csv).toContain('Ana Zayas');
    expect(csv).toContain(t('skills.privacyRecord_student_record'));
  });
}
