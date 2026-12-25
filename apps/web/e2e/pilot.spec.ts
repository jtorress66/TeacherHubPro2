import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { joinSchoolOf, makePrincipal, setPreviewOf } from './database.ts';
import { continueHere, logIn, signUp, skipTour, uniqueEmail, openFromMenu } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** The day `days` from today (UTC), as YYYY-MM-DD. */
const dayFromToday = (days: number): string =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const roster = 'First name,Last name\nAna,Zayas\nBen,Acosta\nCara,Morales\nDan,Rivera\nEva,Ortiz\n';

/** A class of five, so the pilot has enough students to show a result. */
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

/** A colleague who joined the owner's school, signed in to it in a new browser context. */
async function colleagueOf(page: Page, locale: Locale, ownerEmail: string, prefix: string) {
  const context = await page.context().browser()?.newContext();
  if (context === undefined) throw new Error('no browser');
  const other = await context.newPage();
  const email = await signUp(other, locale, uniqueEmail(prefix));
  await joinSchoolOf(email, ownerEmail);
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

  // 2.0 step 3.4 gate: the school owner sets up a pilot with two goals; the "so far" panel
  // compares attendance with the days before the start; a register taken during the pilot moves
  // "so far"; Finish freezes the report, so a later register changes nothing; a principal views
  // but changes nothing; a teacher can't open it.
  test(`a structured pilot from setup to its frozen report (${locale})`, async ({ page }) => {
    test.setTimeout(300_000);
    const email = await signUp(page, locale, uniqueEmail('pilot'));
    await setPreviewOf(email, true);
    const classPath = await classOfFive(page, locale);
    const start = dayFromToday(-7);

    // One student away before the start (80%); everyone in during it (100%).
    await register(page, locale, classPath, dayFromToday(-10), ['Ana Zayas']);
    await register(page, locale, classPath, dayFromToday(-5), []);

    await page.goto(`/${locale}/app`);
    await openFromMenu(page, locale, t('skills.pilotNav'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('skills.pilotNav'));
    await expect(page.getByText(t('skills.pilotStep4'))).toBeVisible();

    // Too short a pilot is refused in the pilot's own words.
    const form = page.getByRole('form', { name: t('skills.pilotSetupTitle') });
    await form.getByLabel(t('skills.pilotName')).fill('Pilot 2026');
    await form.getByLabel(t('skills.pilotStart')).fill(start);
    await form.getByLabel(t('skills.pilotEnd')).fill(dayFromToday(7));
    await form.getByRole('checkbox', { name: t('skills.pilotGoal_attendance') }).check();
    await form
      .getByLabel(t('skills.pilotTargetLabel', { goal: t('skills.pilotGoal_attendance') }))
      .fill('95');
    await form.getByRole('checkbox', { name: t('skills.pilotGoal_time_saved') }).check();
    await form.getByRole('button', { name: t('skills.pilotCreate') }).click();
    await expect(page.getByText(t('skills.pilotErrorLength'))).toBeVisible();

    const again = page.getByRole('form', { name: t('skills.pilotSetupTitle') });
    await expect(again.getByLabel(t('skills.pilotName'))).toHaveValue('Pilot 2026');
    await again.getByLabel(t('skills.pilotEnd')).fill(dayFromToday(35));
    await again.getByRole('button', { name: t('skills.pilotCreate') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.pilotDone_created'));

    // So far: attendance 80% before, 100% during, target 95% reached; no hours saved yet.
    const current = page.getByTestId('pilot-current');
    await expect(current.getByRole('heading', { name: 'Pilot 2026' })).toBeVisible();
    await expect(current).toContainText(t('skills.pilotStatus_running'));
    const attendance = current.getByTestId('pilot-measure-attendance');
    await expect(attendance.getByRole('cell')).toHaveText([
      value(80),
      value(100),
      t('skills.pilotUnit_points', { value: '+20' }),
      value(95),
      t('skills.pilotMet_yes'),
    ]);
    await expect(current.getByTestId('pilot-measure-time_saved')).toBeVisible();
    await expect(current).toContainText('Historia 6');
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: test.info().outputPath(`pilot-${locale}.png`), fullPage: true });

    // A register taken during the pilot moves "so far": two away of five → 80% over both days.
    await register(page, locale, classPath, dayFromToday(-3), ['Ana Zayas', 'Ben Acosta']);
    await page.goto(`/${locale}/app/pilot`);
    await expect(page.getByTestId('pilot-measure-attendance').getByRole('cell').nth(1)).toHaveText(
      value(80),
    );

    // A principal views the pilot and changes nothing.
    const principal = await colleagueOf(page, locale, email, 'pilot-principal');
    await makePrincipal(principal.email);
    const p = principal.page;
    await signInAgain(p, locale, principal.email);
    await openFromMenu(p, locale, t('skills.pilotNav'));
    await expect(p.getByTestId('pilot-view-only')).toHaveText(t('skills.pilotViewOnly'));
    await expect(p.getByTestId('pilot-current')).toContainText('Pilot 2026');
    await expect(p.getByRole('button', { name: t('skills.pilotFinish') })).toHaveCount(0);
    await expect(p.getByRole('button', { name: t('skills.pilotDelete') })).toHaveCount(0);
    await principal.context.close();

    // A teacher has no pilot page.
    const teacher = await colleagueOf(page, locale, email, 'pilot-teacher');
    await signInAgain(teacher.page, locale, teacher.email);
    await expect(
      teacher.page.getByRole('link', {
        name: t('skills.pilotNav'),
        exact: true,
        includeHidden: true,
      }),
    ).toHaveCount(0);
    expect((await teacher.page.goto(`/${locale}/app/pilot`))?.status()).toBe(404);
    await teacher.context.close();

    // Finish freezes the report; a register taken afterwards changes nothing.
    await page.getByRole('button', { name: t('skills.pilotFinish') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.pilotDone_finished'));
    await register(page, locale, classPath, dayFromToday(-1), [
      'Ana Zayas',
      'Ben Acosta',
      'Cara Morales',
    ]);
    await page.goto(`/${locale}/app/pilot`);
    const done = page.getByTestId('pilot-finished');
    await expect(done.getByTestId('pilot-measure-attendance').getByRole('cell').nth(1)).toHaveText(
      value(80),
    );
    await done.getByLabel(t('skills.pilotLesson')).fill('Short daily check-ins helped.');
    await done.getByRole('button', { name: t('skills.pilotLessonSave') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.pilotDone_lesson'));

    // A new pilot can be set up once the last has finished.
    await expect(page.getByRole('form', { name: t('skills.pilotSetupTitle') })).toBeVisible();

    // The printable report: recorded results only, frozen, with what the school learned.
    await page
      .getByTestId('pilot-finished')
      .getByRole('link', { name: t('skills.pilotOpenReport') })
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t('skills.pilotReportTitle', { name: 'Pilot 2026' }),
    );
    await expect(page.getByTestId('pilot-source')).toBeVisible();
    await expect(page.getByTestId('pilot-frozen')).toBeVisible();
    await expect(page.getByTestId('pilot-frozen')).not.toHaveText(t('skills.pilotReportLive'));
    await expect(page.getByTestId('pilot-measure-attendance').getByRole('cell').nth(1)).toHaveText(
      value(80),
    );
    await expect(page.getByText('Short daily check-ins helped.')).toBeVisible();
    await expect(page.getByRole('button', { name: t('attendance.print') })).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`pilot-report-${locale}.png`),
      fullPage: true,
    });
  });
}
