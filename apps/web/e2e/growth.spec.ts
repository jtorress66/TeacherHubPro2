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

const words = {
  en: {
    goal: 'Use wait time after each question',
    wentWell: 'Ana Zayas explained halves to the class',
    plan: 'Fractions week',
    theme: 'Fraction strips',
  },
  es: {
    goal: 'Dar tiempo de espera tras cada pregunta',
    wentWell: 'Ana Zayas explicó las mitades a la clase',
    plan: 'Semana de fracciones',
    theme: 'Tiras de fracciones',
  },
} as const;

/** A colleague of the owner's school, signed in to it in a new browser context. */
async function colleagueOf(page: Page, locale: Locale, ownerEmail: string, admin: boolean) {
  const context = await page.context().browser()?.newContext();
  if (context === undefined) throw new Error('no browser');
  const other = await context.newPage();
  const email = await signUp(other, locale, uniqueEmail(admin ? 'growth-admin' : 'growth-peer'));
  await joinSchoolOf(email, ownerEmail);
  if (admin) await makeSchoolAdmin(email);
  // A session keeps the school it signed in to, so the colleague signs in again.
  await context.clearCookies();
  await skipTour(other);
  await logIn(other, locale, email);
  await continueHere(other, locale);
  await expect(other).toHaveURL(new RegExp(`/${locale}/app`));
  return { context, page: other };
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const w = words[locale];

  // 2.0 step 3.2 gate: a goal, a reflection whose student name never reaches the AI, coaching,
  // an idea kept to try next, a plan review, and nobody else can open the page.
  test(`a teacher's private growth coach: goals, coaching and a plan review (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const email = await signUp(page, locale, uniqueEmail('growth'));
    await setPreviewOf(email, true);
    await classWithStudents(page, locale);

    // A weekly plan to reflect on and review.
    await page.goto(`/${locale}/app/plans/new?kind=weekly`);
    await page.getByLabel(t('planner.planTitle')).fill(w.plan);
    const monday = page.locator('details.plan-day').first();
    await monday.locator('summary').click();
    await monday
      .getByLabel(`${t('planner.theme')} (${t('planner.day_Mon')})`, { exact: true })
      .fill(w.theme);
    await page.getByRole('button', { name: t('planner.save') }).click();
    await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/u);

    // The Command Center opens My growth, which says it is private and explains the steps.
    await page.goto(`/${locale}/app`);
    await page.getByTestId('growth-link').getByRole('link').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('skills.growthNav'));
    await expect(page.getByTestId('growth-private')).toHaveText(t('skills.growthPrivate'));
    await expect(page.getByText(t('skills.growthStep2'))).toBeVisible();
    await expect(page.getByText(t('skills.growthNamesHint'))).toBeVisible();
    expect(await axe(page)).toEqual([]);

    // A goal.
    const goalForm = page.getByRole('form', { name: t('skills.growthGoalNew') });
    await goalForm.getByLabel(t('skills.growthGoalTitle'), { exact: true }).fill(w.goal);
    await goalForm
      .getByLabel(t('skills.growthGoalFocus'))
      .selectOption({ label: t('skills.growthFocus_questioning') });
    await goalForm.getByRole('button', { name: t('skills.growthGoalAdd') }).click();
    await expect(page.getByRole('status').first()).toHaveText(t('skills.growthDone_goal'));
    const goal = page.getByTestId('growth-goal');
    await expect(goal).toContainText(w.goal);
    await expect(goal).toContainText(t('skills.growthStatus_active'));

    // A reflection that names a student: the coach hears ★ instead of the name.
    const reflect = page.getByRole('form', { name: t('skills.growthReflect') });
    await reflect.getByLabel(t('skills.growthReflectPlan')).selectOption({ label: w.plan });
    await reflect.getByLabel(t('skills.growthReflectGoal')).selectOption({ label: w.goal });
    await reflect.getByLabel(t('skills.growthWentWell')).fill(w.wentWell);
    await reflect.getByRole('button', { name: t('skills.growthReflectSubmit') }).click();
    await expect(page.getByRole('status').first()).toHaveText(t('skills.growthDone_coached'), {
      timeout: 60_000,
    });
    const reflection = page.getByTestId('growth-reflection');
    const coaching = reflection.locator('.growth-coaching');
    await expect(coaching).toContainText(`★ ${w.wentWell.split(' ').slice(2).join(' ')}`);
    await expect(coaching).not.toContainText('Ana');
    await expect(coaching).not.toContainText('Zayas');
    await expect(reflection).toContainText(t('skills.growthOnPlan', { plan: w.plan }));

    // One idea kept to try next, then marked tried.
    await reflection
      .getByTestId('growth-strategy')
      .first()
      .getByRole('button', { name: t('skills.growthSaveIdea') })
      .click();
    const idea = page.getByTestId('growth-idea');
    await expect(idea).toHaveCount(1);
    await idea.getByRole('button', { name: t('skills.growthMarkTried') }).click();
    await expect(idea).toContainText(t('skills.growthTried'));

    // A review of the plan: every checklist point, one to improve.
    const review = page.getByRole('form', { name: t('skills.growthReview') });
    await review.getByLabel(t('skills.growthReviewPlan')).selectOption({ label: w.plan });
    await review.getByRole('button', { name: t('skills.growthReviewSubmit') }).click();
    await expect(page.getByRole('status').first()).toHaveText(t('skills.growthDone_reviewed'), {
      timeout: 60_000,
    });
    const reviewed = page.getByTestId('growth-review');
    await expect(reviewed).toContainText(t('skills.growthReviewOf', { plan: w.plan }));
    await expect(reviewed.getByTestId('growth-check')).toHaveCount(6);
    await expect(reviewed.locator('.growth-rating.is-improve')).toHaveCount(1);
    await expect(page.getByTestId('growth-goal-entry')).toContainText(w.goal);
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`growth-${locale}.png`),
      fullPage: true,
    });

    // A colleague and the school's admin cannot open it; their own page is empty.
    for (const admin of [false, true]) {
      const other = await colleagueOf(page, locale, email, admin);
      await other.page.goto(`/${locale}/app/growth`);
      await expect(other.page.getByRole('heading', { level: 1 })).toHaveText(t('skills.growthNav'));
      await expect(other.page.locator('main')).not.toContainText(w.goal);
      await expect(other.page.locator('main')).not.toContainText(w.plan);
      await expect(other.page.getByTestId('growth-reflection')).toHaveCount(0);
      await other.context.close();
    }
  });
}
