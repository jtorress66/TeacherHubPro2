import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp, uniqueEmail } from './helpers.ts';

// Buttons fade to their new color after a click; the contrast checks need them settled.
test.use({ reducedMotion: 'reduce' });

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const app = `/${locale}/app`;
  const next = (page: Page) => page.getByTestId('next-step');

  test(`a new teacher is never stuck: every empty page has its next step (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await signUp(page, locale, uniqueEmail('next'));

    // The first day shows what to do first, not five empty boxes.
    await expect(page.getByRole('heading', { name: t('onboarding.title') })).toBeVisible();
    await expect(page.getByText(t('commandCenter.recommendationsEmpty'))).toHaveCount(0);
    await page.getByRole('button', { name: t('onboarding.dismiss') }).click();
    await expect(next(page)).toContainText(t('nextStep.dashboard'));
    expect(await axe(page)).toEqual([]);

    // Without a class, each page that needs one offers to create it.
    const create = { name: t('onboarding.firstClass'), exact: true };
    for (const path of [
      'attendance',
      'assignments',
      'gradebook',
      'students',
      'learning',
      'live',
      'prep',
      'messages',
    ]) {
      await page.goto(`${app}/${path}`);
      await expect(next(page).getByRole('link', create), path).toHaveAttribute(
        'href',
        `${app}/classes#new-class`,
      );
    }
    expect(await axe(page)).toEqual([]);
    await next(page).getByRole('link', create).click();
    const form = page.getByRole('form', { name: t('classes.newClass') });
    await form.getByLabel(t('classes.name')).fill('Arte 5');
    await form.getByRole('button', { name: t('classes.create') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Arte 5');
    const classPath = new URL(page.url()).pathname;

    // A class without students: each of its pages leads to adding them, already open.
    for (const path of [
      'attendance',
      'gradebook',
      'report-cards',
      'student-links',
      'portal-links',
      'pickup-list',
    ]) {
      await page.goto(`${classPath}/${path}`);
      await expect(
        next(page).getByRole('link', { name: t('classes.addStudents'), exact: true }),
        path,
      ).toBeVisible();
    }
    await next(page)
      .getByRole('link', { name: t('classes.addStudents'), exact: true })
      .click();
    await expect(page.getByRole('form', { name: t('students.importTitle') })).toBeVisible();
  });

  test(`with a class, empty pages lead to what fills them (${locale})`, async ({ page }) => {
    await signUp(page, locale, uniqueEmail('fills'));
    const classPath = await classWithStudents(page, locale);
    const leads = async (path: string, name: string, href: string) => {
      await page.goto(path);
      await expect(next(page).getByRole('link', { name, exact: true }), path).toHaveAttribute(
        'href',
        href,
      );
    };
    await leads(`${app}/live`, t('nextStep.createGame'), `${app}/games`);
    await leads(
      `${app}/messages`,
      t('nextStep.familyLinks', { name: 'Historia 6' }),
      `${classPath}/portal-links`,
    );
    await leads(`${classPath}/standards`, t('nextStep.newPlan'), `${app}/plans/new`);
    await leads(`${classPath}/skills`, t('assignmentsPage.open'), `${classPath}/assignments`);
    expect(await axe(page)).toEqual([]);

    // On a phone, a short page keeps the top bar small.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${app}/messages`);
    expect((await page.locator('aside.sidebar').boundingBox())?.height).toBeLessThan(110);
    await page.setViewportSize({ width: 1280, height: 720 });

    // The dashboard is the teacher's day again, and an empty week leads to a lesson plan.
    await page.goto(app);
    await expect(page.getByText(t('commandCenter.upcomingEmpty'))).toBeVisible();
    await expect(
      page.getByRole('link', { name: t('nextStep.newPlan'), exact: true }),
    ).toHaveAttribute('href', `${app}/plans/new`);
  });
}
