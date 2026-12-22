import { expect, type Page } from '@playwright/test';
import { reveal, take, worker, type Tour } from './tour-state.ts';

// TeacherHubPro 2.0 screens for school leaders (learning across the school, a verified impact
// report, the privacy center and a pilot) and for the teacher's own growth (the private coach and
// the shared library). Every student is made up.

/** The day `days` from today (UTC), as YYYY-MM-DD. */
const dayFromToday = (days: number): string =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** Past registers for the imported class: one student away on some days, everyone in on others. */
const registers = [
  { days: -40, absent: ['Noah Williams'] },
  { days: -20, absent: [] },
  { days: -10, absent: ['Liam Santos'] },
  { days: -5, absent: [] },
] as const;

async function takeRegisters(tour: Tour) {
  const { page, t } = tour;
  for (const { days, absent } of registers) {
    const date = dayFromToday(days);
    await page.goto(`${tour.importedClass}/attendance?date=${date}`);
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
}

export async function leaders(tour: Tour) {
  const { page, locale } = tour;
  await page.goto(`/${locale}/app/school/learning`);
  await expect(page.getByTestId('school-skill').first()).toBeVisible();
  await take(tour, 'schoolLearning', { focus: page.locator('main dl').first() });

  await takeRegisters(tour);
  await impactReport(tour);
  await page.goto(`/${locale}/app/privacy`);
  const log = page.locator('section#access-log');
  await expect(page.getByTestId('access-log')).toBeVisible();
  await reveal(log);
  await take(tour, 'privacyCenter', { focus: log });
  await pilot(tour);
}

/** The last 30 days against the 30 before, previewed and then published with its seal. */
async function impactReport(tour: Tour) {
  const { page, t, locale } = tour;
  await page.goto(`/${locale}/app/impact`);
  const form = page.getByRole('form', { name: t('skills.impactMakeTitle') });
  await form.getByLabel(t('skills.impactTitle')).fill(tour.words.impactTitle);
  await form.getByLabel(t('skills.impactFrom')).fill(dayFromToday(-30));
  await form.getByLabel(t('skills.impactTo')).fill(dayFromToday(-1));
  await form.getByRole('button', { name: t('skills.impactPreviewButton') }).click();
  const preview = page.getByTestId('impact-preview');
  await preview.getByRole('button', { name: t('skills.impactPublish') }).click();
  await expect(page.getByTestId('impact-verified')).toHaveText(t('skills.impactVerified'));
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await take(tour, 'impactReport', { focus: page.getByTestId('impact-verified') });
}

/** A pilot that started a week ago, with an attendance target and hours saved. */
async function pilot(tour: Tour) {
  const { page, t, locale } = tour;
  await page.goto(`/${locale}/app/pilot`);
  const form = page.getByRole('form', { name: t('skills.pilotSetupTitle') });
  await form.getByLabel(t('skills.pilotName')).fill(tour.words.pilotName);
  await form.getByLabel(t('skills.pilotStart')).fill(dayFromToday(-7));
  await form.getByLabel(t('skills.pilotEnd')).fill(dayFromToday(35));
  const attendance = t('skills.pilotGoal_attendance');
  await form.getByRole('checkbox', { name: attendance }).check();
  await form.getByLabel(t('skills.pilotTargetLabel', { goal: attendance })).fill('95');
  await form.getByRole('checkbox', { name: t('skills.pilotGoal_time_saved') }).check();
  await form.getByRole('button', { name: t('skills.pilotCreate') }).click();
  await expect(page.getByRole('status')).toHaveText(t('skills.pilotDone_created'));
  const current = page.getByTestId('pilot-current');
  await reveal(current);
  await take(tour, 'pilot', { focus: current });
}

/** A goal, a reflection on the sample lesson plan with the coach’s ideas, one idea kept. */
export async function growth(tour: Tour) {
  const { page, t, locale, words } = tour;
  // The lesson the teacher reflects on, saved with a title so the coach’s timeline names it.
  await page.goto(`/${locale}/app/plans/new?kind=weekly`);
  await page.getByLabel(t('planner.planTitle')).fill(t('sample.planUnit'));
  await page.getByRole('button', { name: t('planner.save') }).click();
  await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/u);
  await page.goto(`/${locale}/app/growth`);
  const goalForm = page.getByRole('form', { name: t('skills.growthGoalNew') });
  await goalForm.getByLabel(t('skills.growthGoalTitle'), { exact: true }).fill(words.growthGoal);
  await goalForm
    .getByLabel(t('skills.growthGoalFocus'))
    .selectOption({ label: t('skills.growthFocus_questioning') });
  await goalForm.getByRole('button', { name: t('skills.growthGoalAdd') }).click();
  await expect(page.getByTestId('growth-goal')).toContainText(words.growthGoal);

  const reflect = page.getByRole('form', { name: t('skills.growthReflect') });
  await choosePlan(tour);
  await reflect.getByLabel(t('skills.growthReflectGoal')).selectOption({ label: words.growthGoal });
  await reflect.getByLabel(t('skills.growthWentWell')).fill(words.growthWentWell);
  await reflect.getByRole('button', { name: t('skills.growthReflectSubmit') }).click();
  await expect(page.getByRole('status').first()).toHaveText(t('skills.growthDone_coached'), worker);
  const reflection = page.getByTestId('growth-reflection').first();
  await reflection
    .getByTestId('growth-strategy')
    .first()
    .getByRole('button', { name: t('skills.growthSaveIdea') })
    .click();
  await expect(page.getByTestId('growth-idea')).toHaveCount(1);
  await reveal(reflection);
  await take(tour, 'growthCoach', { focus: reflection });
  await library(tour);
}

/** The first lesson plan with a title, or else the first plan. */
async function choosePlan(tour: Tour) {
  const { page, t } = tour;
  const plans = page.getByLabel(t('skills.growthReflectPlan'));
  const labels = (await plans.locator('option').allTextContents()).slice(1);
  const titled = labels.find((label) => label !== t('skills.growthUntitledPlan'));
  await plans.selectOption(titled === undefined ? { index: 1 } : { label: titled });
}

/** Shares the page's work with the school, confirming it is the teacher's own. */
async function share(page: Page, tour: Tour) {
  const { t } = tour;
  await page.getByRole('link', { name: t('skills.libraryShareButton') }).click();
  const form = page.locator('.library-share-form');
  await form.getByLabel(t('skills.libraryShareSummary')).fill(tour.words.shareSummary);
  await form.getByLabel(t('skills.libraryShareConfirm')).check();
  await form.getByRole('button', { name: t('skills.libraryShareSubmit') }).click();
  await expect(page.getByRole('status').first()).toHaveText(t('skills.libraryDone_shared'));
}

/** The rubric, the space game and the project go to the school’s library. */
async function library(tour: Tour) {
  const { page, t, locale, words } = tour;
  await page.goto(`/${locale}/app/rubrics`);
  await page.locator('main a[href*="/rubrics/"]').first().click();
  await share(page, tour);
  await page.goto(`/${locale}/app/games`);
  await page.getByRole('link', { name: words.spaceGame }).first().click();
  await share(page, tour);
  await page.goto(tour.importedClass);
  await page.getByRole('link', { name: t('skills.projectNav') }).click();
  await page.getByRole('link', { name: words.projectTitle }).first().click();
  await share(page, tour);
  await page.goto(`/${locale}/app/library`);
  const cards = page.getByTestId('library-card');
  await expect(cards.first()).toBeVisible();
  await reveal(page.locator('.library-filters'));
  await take(tour, 'sharedLibrary', { focus: cards.first() });
}
