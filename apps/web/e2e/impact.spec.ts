import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { joinSchoolOf, makePrincipal, makeSuperAdmin, setPreviewOf } from './database.ts';
import { continueHere, logIn, signUp, skipTour, uniqueEmail, openFromMenu } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** The day `days` from today (UTC), as YYYY-MM-DD. */
const dayFromToday = (days: number): string =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const roster = 'First name,Last name\nAna,Zayas\nBen,Acosta\nCara,Morales\nDan,Rivera\nEva,Ortiz\n';

/** A class of five, so the report has enough students to show a result. */
async function classOfFive(page: Page, locale: Locale): Promise<string> {
  const t = createTranslator(locale);
  await page.getByRole('link', { name: t('nav.classes'), exact: true }).click();
  const form = page.getByRole('form', { name: t('classes.newClass') });
  await form.getByLabel(t('classes.name')).fill('Historia 6');
  await form.getByRole('button', { name: t('classes.create') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Historia 6');
  const importForm = page.getByRole('form', { name: t('students.importTitle') });
  await importForm.getByLabel(t('students.file')).setInputFiles({
    name: 'roster.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(roster, 'utf8'),
  });
  await importForm.getByRole('button', { name: t('students.import') }).click();
  await expect(page.getByRole('status')).toHaveText(t('students.imported', { count: 5 }));
  return new URL(page.url()).pathname;
}

/** Takes the day's register with the named students absent and everyone else present. */
async function register(
  page: Page,
  locale: Locale,
  classPath: string,
  date: string,
  absent: readonly string[],
) {
  const t = createTranslator(locale);
  await page.goto(`${classPath}/attendance?date=${date}`);
  await expect(page.getByLabel(t('attendance.date'))).toHaveValue(date);
  await page.getByRole('button', { name: t('attendance.markAllPresent') }).click();
  for (const name of absent) {
    await page
      .getByRole('group', { name: t('attendance.statusFor', { name }) })
      .getByLabel(t('attendance.status_absent'))
      .check();
  }
  await page.getByRole('button', { name: t('attendance.submit'), exact: true }).click();
  await expect(page.getByTestId('day-status')).toHaveText(t('attendance.dayStatus_submitted'));
}

/** Someone else, signed up in a new browser context. */
async function someoneElse(page: Page, locale: Locale, prefix: string) {
  const context = await page.context().browser()?.newContext();
  if (context === undefined) throw new Error('no browser');
  const other = await context.newPage();
  const email = await signUp(other, locale, uniqueEmail(prefix));
  return { context, page: other, email };
}

async function signInAgain(page: Page, locale: Locale, email: string) {
  await page.context().clearCookies();
  await skipTour(page);
  await logIn(page, locale, email);
  await continueHere(page, locale);
  await expect(page).toHaveURL(new RegExp(`/${locale}/app`));
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const value = (n: number) => t('skills.pilotUnit_percent', { value: String(n) });
  const attendanceCells = (page: Page) =>
    page.getByTestId('impact-measure-attendance').getByRole('cell');

  // 2.0 step 4.2 gate: the owner makes a report over a period with registers; the preview shows
  // the expected before and during; publishing freezes it, so a later register changes nothing;
  // its seal is verified; a principal views it and changes nothing; a teacher gets 404; the share
  // link shows the same numbers and code signed out, until it is turned off; the super admin sees
  // it; too short a period is refused.
  test(`a verified impact report from preview to share link (${locale})`, async ({ page }) => {
    test.setTimeout(300_000);
    const title = `Fall ${locale} ${String(Date.now())}`;
    const email = await signUp(page, locale, uniqueEmail('impact'));
    await setPreviewOf(email, true);
    const classPath = await classOfFive(page, locale);

    // One student away before the period (80%); everyone in during it (100%).
    await register(page, locale, classPath, dayFromToday(-40), ['Ana Zayas']);
    await register(page, locale, classPath, dayFromToday(-20), []);

    await page.goto(`/${locale}/app`);
    await openFromMenu(page, locale, t('skills.impactNav'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('skills.impactNav'));
    await expect(page.getByText(t('skills.impactStep4'))).toBeVisible();

    // Too short a period is refused in the report's own words.
    const form = page.getByRole('form', { name: t('skills.impactMakeTitle') });
    await form.getByLabel(t('skills.impactTitle')).fill(title);
    await form.getByLabel(t('skills.impactFrom')).fill(dayFromToday(-10));
    await form.getByLabel(t('skills.impactTo')).fill(dayFromToday(-1));
    await form.getByRole('button', { name: t('skills.impactPreviewButton') }).click();
    await expect(page.getByText(t('skills.impactErrorLength'))).toBeVisible();
    await expect(page.getByTestId('impact-preview')).toHaveCount(0);

    // The preview: attendance 80% in the 30 days before, 100% during. Nothing saved yet.
    const again = page.getByRole('form', { name: t('skills.impactMakeTitle') });
    await expect(again.getByLabel(t('skills.impactTitle'))).toHaveValue(title);
    await again.getByLabel(t('skills.impactFrom')).fill(dayFromToday(-30));
    await again.getByRole('button', { name: t('skills.impactPreviewButton') }).click();
    const preview = page.getByTestId('impact-preview');
    await expect(preview.getByRole('heading', { name: title })).toBeVisible();
    await expect(attendanceCells(page)).toHaveText([
      value(80),
      value(100),
      t('skills.pilotUnit_points', { value: '+20' }),
    ]);
    await expect(preview.getByTestId('impact-limits')).toHaveText(t('skills.impactLimits'));
    await expect(preview.getByTestId('impact-time')).toHaveText(t('skills.impactTimeNone'));
    await expect(page.getByText(t('skills.impactNone'))).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`impact-preview-${locale}.png`),
      fullPage: true,
    });

    // Publish: frozen and sealed.
    await preview.getByRole('button', { name: t('skills.impactPublish') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.impactDone_published'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.getByTestId('impact-verified')).toHaveText(t('skills.impactVerified'));
    const code = (await page.getByTestId('impact-code').textContent()) ?? '';
    expect(code).toMatch(/^[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/u);
    const reportPath = new URL(page.url()).pathname;
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`impact-report-${locale}.png`),
      fullPage: true,
    });

    // A register taken afterwards, inside the period, changes nothing.
    await register(page, locale, classPath, dayFromToday(-15), [
      'Ana Zayas',
      'Ben Acosta',
      'Cara Morales',
    ]);
    await page.goto(reportPath);
    await expect(attendanceCells(page).nth(1)).toHaveText(value(100));
    await expect(page.getByTestId('impact-code')).toHaveText(code);

    // The school's own summary, and its choice about TeacherHubPro's totals.
    await page.getByLabel(t('skills.impactSummaryLabel')).fill('Daily check-ins helped.');
    await page.getByRole('button', { name: t('skills.impactSummarySave') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.impactDone_summary'));
    await expect(page.getByTestId('impact-summary-text')).toHaveText('Daily check-ins helped.');
    await page.getByLabel(t('skills.impactTotalsLabel')).check();
    await page.getByRole('button', { name: t('skills.impactTotalsSave') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.impactDone_totals'));
    await expect(page.getByLabel(t('skills.impactTotalsLabel'))).toBeChecked();

    // A share link, shown once, opens the same report signed out.
    await page.getByRole('button', { name: t('skills.impactShareCreate') }).click();
    const url = await page.getByTestId('impact-share-url').inputValue();
    expect(url).toContain(`/${locale}/impact/`);
    const visitor = await page.context().browser()?.newContext();
    if (visitor === undefined) throw new Error('no browser');
    const v = await visitor.newPage();
    await v.goto(url);
    await expect(v.getByText(t('skills.impactSharedTitle'))).toBeVisible();
    await expect(v.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(v.getByTestId('impact-code')).toHaveText(code);
    await expect(v.getByTestId('impact-verified')).toHaveText(t('skills.impactVerified'));
    await expect(attendanceCells(v)).toHaveText([
      value(80),
      value(100),
      t('skills.pilotUnit_points', { value: '+20' }),
    ]);
    await expect(v.getByTestId('impact-summary-text')).toHaveText('Daily check-ins helped.');
    for (const name of ['Zayas', 'Acosta', 'Morales']) {
      await expect(v.getByText(name)).toHaveCount(0);
    }
    expect(await axe(v)).toEqual([]);
    await v.screenshot({
      path: test.info().outputPath(`impact-shared-${locale}.png`),
      fullPage: true,
    });

    // Turned off, the link opens nothing.
    await page.goto(reportPath);
    await expect(page.getByTestId('impact-share-status')).not.toHaveText(
      t('skills.impactShareOff'),
    );
    await page.getByRole('button', { name: t('skills.impactShareStop') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.impactDone_stopped'));
    await v.goto(url);
    await expect(
      v.getByRole('alert').filter({ hasText: t('skills.impactSharedNotFound') }),
    ).toBeVisible();
    await visitor.close();

    // The printable copy.
    await page.getByRole('link', { name: t('skills.impactPrint') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.getByRole('button', { name: t('attendance.print') })).toBeVisible();
    await expect(page.getByTestId('impact-code')).toHaveText(code);

    // A principal views the report and changes nothing.
    const principal = await someoneElse(page, locale, 'impact-principal');
    await joinSchoolOf(principal.email, email);
    await makePrincipal(principal.email);
    const p = principal.page;
    await signInAgain(p, locale, principal.email);
    await openFromMenu(p, locale, t('skills.impactNav'));
    await expect(p.getByTestId('impact-view-only')).toHaveText(t('skills.impactViewOnly'));
    await expect(p.getByRole('form', { name: t('skills.impactMakeTitle') })).toHaveCount(0);
    await p.getByRole('link', { name: title }).click();
    await expect(p.getByTestId('impact-code')).toHaveText(code);
    await expect(p.getByRole('button', { name: t('skills.impactDelete') })).toHaveCount(0);
    await expect(p.getByRole('button', { name: t('skills.impactShareCreate') })).toHaveCount(0);
    await principal.context.close();

    // A teacher has no impact reports.
    const teacher = await someoneElse(page, locale, 'impact-teacher');
    await joinSchoolOf(teacher.email, email);
    await signInAgain(teacher.page, locale, teacher.email);
    await expect(
      teacher.page.getByRole('link', {
        name: t('skills.impactNav'),
        exact: true,
        includeHidden: true,
      }),
    ).toHaveCount(0);
    expect((await teacher.page.goto(`/${locale}/app/impact`))?.status()).toBe(404);
    expect((await teacher.page.goto(reportPath))?.status()).toBe(404);
    await teacher.context.close();

    // The super admin sees every school's reports, with the totals from those that agreed.
    const owner = await someoneElse(page, locale, 'impact-owner');
    await makeSuperAdmin(owner.email);
    await owner.page.goto(`/${locale}/app/super-admin/impact`);
    const row = owner.page.getByTestId('impact-admin-row').filter({ hasText: title });
    await expect(row).toContainText(code);
    await expect(owner.page.getByTestId('impact-totals')).not.toContainText(
      t('skills.impactAdminTotalsNone'),
    );
    expect(await axe(owner.page)).toEqual([]);
    await row.getByRole('link', { name: title }).click();
    await expect(owner.page.getByTestId('impact-code')).toHaveText(code);
    await expect(owner.page.getByRole('button', { name: t('skills.impactDelete') })).toHaveCount(0);
    await owner.context.close();

    // Deleting removes it from the school's list.
    await page.goto(reportPath);
    await page.getByRole('button', { name: t('skills.impactDelete') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.impactDone_deleted'));
    await expect(page.getByText(t('skills.impactNone'))).toBeVisible();
  });
}
