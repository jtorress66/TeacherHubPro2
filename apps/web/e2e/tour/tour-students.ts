import { expect, type Page } from '@playwright/test';
import { openFold } from '../helpers.ts';
import { gradedTest } from '../skills-helpers.ts';
import { scrollTo } from './tour-kit.ts';
import { reveal, take, worker, type Tour } from './tour-state.ts';

// The "Know every student" chapter: the imported class's made-up students get confirmed grades on
// two science standards, so Classroom Intelligence has groups, plans and profiles to show.

/** Day and night, shadows (taught on the Space quiz and three tests). */
export const dayAndNight = '5-ESS1-2';
/** The Sun and other stars. */
export const sunAndStars = '5-ESS1-1';

const roster = [
  'Ortiz, Lucía',
  'Rivera, Mateo',
  'Chen, Emma',
  'Williams, Noah',
  'Cruz, Valentina',
  'Santos, Liam',
  'Torres, Camila',
  'Morales, Ethan',
] as const;

/** Each student's score out of 10, in roster order. */
const scoresOf = (scores: readonly number[]) =>
  Object.fromEntries(roster.map((name, index) => [name, scores[index] ?? 0]));

/**
 * Day and night: Lucía, Noah and Ethan need reteaching, Emma and Liam practice, the rest have it.
 * The Sun and stars: Lucía and Ethan need reteaching, Noah and Liam practice.
 */
const tests = [
  { codes: [dayAndNight, sunAndStars], scores: [4, 9, 8, 6, 10, 7, 9, 7] },
  { codes: [dayAndNight], scores: [5, 9, 7, 6, 9, 8, 8, 6] },
  { codes: [sunAndStars], scores: [5, 8, 9, 8, 9, 8, 9, 6] },
] as const;

/** The follow-up check after the plan: the reteach group moves up. */
const check = [8, 9, 8, 8, 10, 8, 9, 7] as const;

export async function students(tour: Tour) {
  await questionStandards(tour);
  await gradeTests(tour);
  await skillGroups(tour);
  await supportPlan(tour);
  await followUp(tour);
  await learningProfile(tour);
  await observations(tour);
  await adaptedAssignment(tour);
  await adaptedGame(tour);
}

/** Opens an assignment of the imported class from its gradebook. */
async function openAssignment(tour: Tour, title: string) {
  const { page } = tour;
  await page.goto(`${tour.importedClass}/gradebook`);
  await page.getByRole('link', { name: title, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
}

/** The Space quiz tests both standards; the AI suggests which question tests which. */
async function questionStandards(tour: Tour) {
  const { page, t } = tour;
  await openAssignment(tour, tour.words.quizTitle);
  for (const code of [dayAndNight, sunAndStars]) {
    await page.getByLabel(t('standards.assignmentCode')).fill(code);
    await page.getByRole('button', { name: t('standards.assignmentAdd') }).click();
    await expect(page.getByRole('list', { name: t('standards.assignmentTitle') })).toContainText(
      code,
    );
  }
  await page.getByRole('link', { name: t('questions.open') }).click();
  const tags = page.getByRole('region', { name: t('standards.questionTagsTitle') });
  await tags
    .getByRole('form', { name: t('standards.suggestButton') })
    .getByRole('button', { name: t('standards.suggestButton') })
    .click();
  await expect(page.getByText(t('standards.suggestDraftNote'))).toBeVisible(worker);
  const draft = page.getByRole('form', { name: t('standards.suggestTitle') });
  await take(tour, 'questionStandards', {
    focus: draft.getByRole('group', { name: t('questions.question', { number: 1 }) }),
  });
  await draft.getByRole('button', { name: t('standards.suggestApprove') }).click();
  await expect(tags.getByRole('status')).toHaveText(t('standards.questionTagsSaved'));
}

/** Three confirmed tests, then the class's skills page. */
async function gradeTests(tour: Tour) {
  const { page, locale } = tour;
  await page.goto(`${tour.importedClass}/gradebook`);
  for (const [index, test] of tests.entries()) {
    const title = tour.words.skillTests[index] ?? '';
    await gradedTest(page, locale, title, test.codes, scoresOf(test.scores));
  }
}

async function skillGroups(tour: Tour) {
  const { page } = tour;
  await page.goto(`${tour.importedClass}/skills`);
  const standard = page.getByRole('region', { name: dayAndNight });
  await expect(standard.getByTestId('group-reteach')).toContainText('Lucía Ortiz');
  await reveal(standard);
  await take(tour, 'skillGroups', { focus: standard });
}

/** The AI drafts a plan for the day-and-night reteach group; the teacher sets the goal and approves. */
async function supportPlan(tour: Tour) {
  const { page, t } = tour;
  await page
    .getByRole('region', { name: dayAndNight })
    .getByTestId('group-reteach')
    .getByRole('button', { name: t('skills.planDraft') })
    .click();
  await expect(page.getByText(t('skills.planDraftNote'))).toBeVisible(worker);
  const form = page.getByRole('form', { name: t('skills.planTitle') });
  await form.getByLabel(t('skills.planGoal')).fill(tour.words.planGoal);
  await take(tour, 'supportPlan', { focus: form });
  await form.getByRole('button', { name: t('skills.planApprove') }).click();
  await expect(page.getByRole('status')).toHaveText(t('skills.planSaved'));
}

/** A follow-up check on day and night, linked to the plan, and the teacher's outcome. */
async function followUp(tour: Tour) {
  const { page, t, locale } = tour;
  const title = tour.words.skillTests[3];
  await page.goto(`${tour.importedClass}/gradebook`);
  await gradedTest(page, locale, title, [dayAndNight], scoresOf(check));
  await page.goto(`${tour.importedClass}/skills`);
  const plan = page.getByRole('region', { name: dayAndNight }).getByTestId('support-plan');
  await plan.getByLabel(t('skills.followUpCheck')).selectOption({ label: title });
  await plan.getByRole('button', { name: t('skills.followUpLink') }).click();
  await expect(plan.getByTestId('follow-up-row')).toHaveCount(3);
  const outcome = plan.getByRole('form', { name: t('skills.outcomeTitle') });
  await outcome.getByRole('radio', { name: t('skills.outcome_worked'), exact: true }).check();
  await outcome.getByLabel(t('skills.outcomeNote')).fill(tour.words.outcomeNote);
  await outcome.getByRole('button', { name: t('skills.outcomeSave') }).click();
  const saved = page.getByRole('region', { name: dayAndNight }).getByTestId('support-plan');
  await expect(saved.getByTestId('plan-outcome')).toContainText(tour.words.outcomeNote);
  const result = saved.getByRole('region', { name: t('skills.followUpTitle') });
  await reveal(result);
  await take(tour, 'followUp', { focus: result });
}

/** Lucía's profile, then the supports her teacher ticks for her (reading). */
async function learningProfile(tour: Tour) {
  const { page, t } = tour;
  await page.goto(tour.importedClass);
  await page.getByRole('link', { name: 'Ortiz', exact: true }).click();
  await expect(page.getByTestId('skill-tile').first()).toBeVisible();
  await take(tour, 'learningProfile', { focus: page.locator('.profile-hero') });

  const supports = page.getByRole('form', { name: t('skills.supportsTitle') });
  for (const name of ['easy_font', 'read_aloud', 'one_at_a_time', 'extra_time'] as const) {
    await supports
      .getByRole('checkbox', { name: t(`skills.support_${name}`), exact: true })
      .check();
  }
  await supports.getByLabel(t('skills.interestLabel', { number: 1 })).fill(tour.words.interest);
  await supports.getByRole('button', { name: t('skills.supportsSave') }).click();
  await expect(
    page.getByRole('status').filter({ hasText: t('skills.supportsSaved') }),
  ).toBeVisible();
  await scrollTo(page, '#supports');
  await take(tour, 'learningSupports', {
    focus: page.getByRole('form', { name: t('skills.supportsTitle') }),
  });
}

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** What the teacher saw Lucía do over three weeks: the pattern, and supports to try. */
async function observations(tour: Tour) {
  const { page, t } = tour;
  await page.goto(tour.importedClass);
  await page.getByRole('link', { name: 'Ortiz', exact: true }).click();
  await page
    .getByRole('navigation', { name: t('skills.tabsLabel') })
    .getByRole('link', { name: t('observe.tab') })
    .click();
  const form = page.getByRole('form', { name: t('observe.quickTitle') });
  const reading = form.locator('.sight-area.area-reading');
  const entries = page.getByTestId('observation');
  const seen = [
    [20, 'loses_place'],
    [13, 'reads_slowly'],
    [12, 'loses_place'],
    [5, 'loses_place'],
    [1, 'reads_slowly'],
  ] as const;
  for (const [index, [days, sighting]] of seen.entries()) {
    await expect(entries).toHaveCount(index);
    await reading.locator('summary').click();
    await reading.getByText(t(`observe.sighting_${sighting}`)).click();
    await form.getByLabel(t('observe.seenOn')).fill(daysAgo(days));
    await form.getByRole('button', { name: t('observe.save') }).click();
  }
  await expect(entries).toHaveCount(seen.length);
  const pattern = page.getByTestId('pattern-reading');
  await reveal(pattern);
  await take(tour, 'observations', { focus: pattern });
}

/** Asks for a reading version and keeps it for the students the app suggests (Lucía). */
async function requestVersion(page: Page, tour: Tour, draftNote: string) {
  const { t } = tour;
  const request = page
    .getByRole('region', { name: t('skills.versionsTitle') })
    .getByRole('form', { name: t('skills.versionsCreate') });
  await request.getByRole('checkbox', { name: t('skills.supportArea_reading') }).check();
  await request.getByRole('button', { name: t('skills.versionsCreate') }).click();
  await expect(page.getByText(draftNote)).toBeVisible(worker);
  const review = page.getByRole('form', { name: t('skills.versionsReview') });
  await expect(
    review
      .getByRole('group', { name: t('skills.versionsWho') })
      .getByRole('checkbox', { name: /Ortiz, Lucía/u }),
  ).toBeChecked();
  return review;
}

/** Approves the version under review; it is then listed as in use for Lucía. */
async function approveVersion(page: Page, tour: Tour) {
  const { t } = tour;
  await page
    .getByRole('form', { name: t('skills.versionsReview') })
    .getByRole('button', { name: t('skills.versionsApprove') })
    .click();
  await expect(
    page.getByRole('status').filter({ hasText: t('skills.versionsSaved') }),
  ).toBeVisible();
}

async function adaptedAssignment(tour: Tour) {
  const { page, t } = tour;
  await openAssignment(tour, tour.words.quizTitle);
  const review = await requestVersion(page, tour, t('skills.versionsDraftNote'));
  const first = review.getByRole('group', { name: t('skills.versionsPrompt', { number: 1 }) });
  await take(tour, 'adaptedAssignment', { focus: first });
  await approveVersion(page, tour);
}

/** A space game for the imported class, set as homework, with a reading version for Lucía. */
async function adaptedGame(tour: Tour) {
  const { page, t, locale, words } = tour;
  await page.goto(`/${locale}/app/games`);
  await openFold(page, t('games.byHand'));
  const form = page.getByRole('form', { name: t('games.newGame') });
  await form.getByLabel(t('games.titleLabel')).fill(words.spaceGame);
  await form.getByLabel(t('games.mode')).selectOption('quiz');
  await form.getByLabel(t('games.class')).selectOption({ label: words.className });
  await form.getByRole('button', { name: t('games.builderAsText') }).click();
  await form
    .getByRole('textbox', { name: t('games.content'), exact: true })
    .fill(words.spaceGameContent);
  await form.getByRole('button', { name: t('games.create') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(words.spaceGame);
  const homework = page.getByRole('region', { name: t('homework.title'), exact: true });
  const due = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await homework.getByLabel(t('homework.dueDate')).fill(due);
  await homework.getByRole('button', { name: t('homework.assign') }).click();
  await expect(homework.getByRole('status')).toHaveText(t('homework.assigned'));

  const review = await requestVersion(page, tour, t('skills.gameVersionsDraftNote'));
  const first = review.getByRole('group', { name: t('skills.gameVersionsItem', { number: 1 }) });
  await take(tour, 'adaptedGame', { focus: first });
  await approveVersion(page, tour);
}
