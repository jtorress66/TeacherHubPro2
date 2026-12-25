import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { joinSchoolOf } from './database.ts';
import {
  classWithStudents,
  continueHere,
  logIn,
  openFold,
  openFromMenu,
  signUp,
  skipTour,
  uniqueEmail,
} from './helpers.ts';

// Buttons fade to their new color after a click; the contrast checks need them settled.
test.use({ reducedMotion: 'reduce' });

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations;

const fitsAPhone = async (page: Page) => {
  const wider = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wider, page.url()).toBeLessThanOrEqual(0);
};

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const chooseMath4 = async (page: Page) => {
    const form = page.getByRole('form', { name: t('standards.mapChoose') });
    await form.getByLabel(t('standards.subject'), { exact: true }).selectOption('math');
    await form.getByLabel(t('standards.grade'), { exact: true }).selectOption('4');
    await form.getByRole('button', { name: t('standards.mapOpenButton') }).click();
    await expect(page.getByTestId('map-row').first()).toBeVisible();
  };

  test(`the menu shows the everyday pages, and the rest one tap away (${locale})`, async ({
    page,
  }) => {
    await signUp(page, locale, uniqueEmail('menu'));
    const menu = page.getByRole('navigation', { name: t('app.name') });
    await expect(menu.getByRole('link')).toHaveText([
      t('nav.dashboard'),
      t('nav.classes'),
      t('nav.attendance'),
      t('nav.lessonPlans'),
      t('nav.assignments'),
      t('nav.gradebook'),
      t('nav.assistant'),
    ]);
    expect(await axe(page)).toEqual([]);

    // One tap opens a group; the group of the open page stays open, and closes on leaving it.
    const rubrics = menu.getByRole('link', { name: t('nav.rubrics'), exact: true });
    await menu.getByText(t('nav.groupCreate'), { exact: true }).click();
    await rubrics.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('rubrics.heading'));
    await expect(rubrics).toHaveAttribute('aria-current', 'page');
    await expect(menu.getByRole('link')).toHaveCount(11);
    expect(await axe(page)).toEqual([]);
    await menu.getByRole('link', { name: t('nav.classes'), exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('classes.title'));
    await expect(rubrics).toBeHidden();
  });

  test(`a class’s page: its students, and what to do in four named groups (${locale})`, async ({
    page,
  }) => {
    await signUp(page, locale, uniqueEmail('classpage'));
    const classPath = await classWithStudents(page, locale);
    const tools = page.getByRole('navigation', { name: t('classes.toolsLabel') });
    await expect(tools.getByRole('heading')).toHaveText([
      t('classes.tools_everyday'),
      t('classes.tools_grades'),
      t('classes.tools_learning'),
      t('classes.tools_families'),
    ]);

    // An empty class starts with the ways to add students open, and they stay open while adding.
    const add = page.getByRole('form', { name: t('students.importTitle') });
    await expect(add).toBeVisible();
    // With students, the page opens on them, and adding more waits in its section.
    await page.goto(classPath);
    await expect(page.getByRole('row', { name: /Zayas/u })).toBeVisible();
    await expect(add).toBeHidden();
    await openFold(page, t('classes.addStudents'));
    await expect(add).toBeVisible();
    await openFold(page, t('classes.settings'));
    await expect(page.getByRole('button', { name: t('classes.archive') })).toBeVisible();
    expect(await axe(page)).toEqual([]);

    // Every tool leads to a page that works.
    const hrefs = await tools
      .getByRole('link')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
    expect(hrefs).toHaveLength(14);
    for (const href of hrefs) expect((await page.request.get(href)).status(), href).toBe(200);

    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(classPath);
    await fitsAPhone(page);
  });

  test(`the curriculum map says what to do next, for who runs the school and who does not (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    const ownerEmail = await signUp(page, locale, uniqueEmail('mapsteps'));
    const classPath = await classWithStudents(page, locale);
    await page.goto(`${classPath}/curriculum-map`);
    await chooseMath4(page);
    await expect(page.getByText(t('standards.mapStep2'))).toBeVisible();
    await expect(page.getByTestId('watch-how')).toHaveCount(0);
    expect(await axe(page)).toEqual([]);

    // Whoever runs the school sets the months of these very standards, and comes back.
    await page.getByRole('link', { name: t('standards.scheduleOpen'), exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('standards.scheduleTitle'));
    const form = page.getByRole('form', { name: t('standards.scheduleTitle') });
    await form.getByLabel(t('standards.scheduleFirstMonth'), { exact: true }).selectOption('8');
    const code = 'CCSS.Math.Content.4.NF.A.1';
    await form
      .getByLabel(t('standards.scheduleMonthFor', { code }), { exact: true })
      .selectOption('9');
    await form.getByRole('button', { name: t('standards.scheduleSave') }).click();
    await page
      .getByRole('status')
      .getByRole('link', { name: t('standards.scheduleBackMap') })
      .click();
    await expect(page).toHaveURL(new RegExp(`${classPath}/curriculum-map$`, 'u'));
    await expect(page.getByText(t('standards.mapNoSchedule'))).toHaveCount(0);
    await expect(page.getByTestId('map-timing').first()).toBeVisible();

    // The school's own map says what happens there too.
    await openFromMenu(page, locale, t('nav.schoolOverview'));
    await page.getByRole('link', { name: t('standards.mapTitle'), exact: true }).click();
    await expect(page.getByText(t('standards.schoolMapStep1'))).toBeVisible();
    await expect(page.getByText(t('standards.schoolMapStep2'))).toBeVisible();
    expect(await axe(page)).toEqual([]);

    // Another teacher, with a grade nobody has scheduled, is told there is nothing to do.
    const context = await browser.newContext();
    const other = await context.newPage();
    const email = await signUp(other, locale, uniqueEmail('mapteacher'));
    await joinSchoolOf(email, ownerEmail);
    await context.clearCookies();
    await skipTour(other);
    await logIn(other, locale, email);
    await continueHere(other, locale);
    await expect(other).toHaveURL(new RegExp(`/${locale}/app`));
    const theirs = await classWithStudents(other, locale);
    await other.goto(`${theirs}/curriculum-map`);
    const choose = other.getByRole('form', { name: t('standards.mapChoose') });
    await choose.getByLabel(t('standards.subject'), { exact: true }).selectOption('math');
    await choose.getByLabel(t('standards.grade'), { exact: true }).selectOption('5');
    await choose.getByRole('button', { name: t('standards.mapOpenButton') }).click();
    await expect(other.getByText(t('standards.mapNoScheduleOthers'))).toBeVisible();
    await expect(
      other.getByRole('link', { name: t('standards.scheduleOpen'), exact: true }),
    ).toHaveCount(0);
    await other.setViewportSize({ width: 320, height: 640 });
    await other.reload();
    await fitsAPhone(other);
    await context.close();
  });
}
