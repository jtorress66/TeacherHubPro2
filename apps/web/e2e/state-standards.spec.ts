import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, stateName, type Locale } from '@thp/i18n';
import { signUp, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const texas = t('standards.set_texas');
  const list = (page: Page) => page.getByLabel(t('planner.standardsList'), { exact: true });
  const course = (page: Page) => page.getByLabel(t('planner.course'), { exact: true });

  // Step 4.3C gate: a Texas school finds its state, makes its list the main one, and the AI, the
  // plan editor and the standards page work from it, by grade and by high school course.
  test(`a school finds its state and works with its standards (${locale})`, async ({ page }) => {
    test.setTimeout(240_000);
    await signUp(page, locale, uniqueEmail('states'));
    await page.goto(`/${locale}/app/settings`);
    const school = page.getByRole('region', { name: t('settings.school') });
    const finder = school.getByRole('region', { name: t('stateFinder.title') });
    const state = finder.getByLabel(t('stateFinder.label'), { exact: true });
    const main = school.getByLabel(t('settings.standardsList'), { exact: true });

    await test.step('every state has an answer', async () => {
      await state.selectOption('VT');
      await expect(finder.getByRole('status')).toContainText(
        t('stateFinder.commonCore', { state: stateName(locale, 'VT') }),
      );
      // Common Core is already the main list of a new school.
      await expect(finder.getByRole('status')).toContainText(t('stateFinder.isMain'));
      await expect(finder.getByRole('button')).toHaveCount(0);
      await state.selectOption('NY');
      const answer = finder.getByRole('status');
      await expect(answer).toContainText(t('stateFinder.own', { state: stateName(locale, 'NY') }));
      await expect(answer).toContainText(t('stateFinder.usesCommonCore'));
      await expect(finder.getByRole('button')).toHaveCount(0);
      await expect(finder.getByRole('link', { name: t('stateFinder.upload') })).toHaveAttribute(
        'href',
        `/${locale}/app/standards/own`,
      );
      await expect(finder.getByRole('link', { name: t('stateFinder.official') })).toHaveAttribute(
        'href',
        /^https:\/\/www\.nysed\.gov\//u,
      );
      expect(await axe(page)).toEqual([]);
    });

    await test.step('one press makes Texas the main list', async () => {
      await state.selectOption('TX');
      await finder.getByRole('button', { name: t('stateFinder.use') }).click();
      await expect(finder.getByRole('status')).toContainText(t('stateFinder.isMain'));
      await expect(main).toHaveValue('texas');
      await expect(state).toHaveValue('TX');
      await expect(school.getByText(t('settings.saved'))).toBeVisible();
      // Saving again keeps it.
      await school.getByRole('button', { name: t('settings.save') }).click();
      await page.reload();
      await expect(main).toHaveValue('texas');
    });

    await test.step('a plan for a high school course asks which one', async () => {
      await page.goto(`/${locale}/app/plans/draft`);
      const form = page.getByRole('form', { name: t('drafts.title') });
      await expect(list(page)).toHaveValue('texas');
      await expect(course(page)).toHaveCount(0);
      await form.getByLabel(t('drafts.grade'), { exact: true }).selectOption('9');
      await expect(course(page)).toBeVisible();
      await form.getByLabel(t('drafts.topic'), { exact: true }).fill('Linear equations');
      await form.getByRole('button', { name: t('drafts.submit') }).click();
      await expect(page.locator('#ai-standards-course-error')).toBeVisible();
      expect(await axe(page)).toEqual([]);
      await course(page).selectOption({ label: 'Algebra I' });
      await form.getByRole('button', { name: t('drafts.submit') }).click();
      await expect(page).toHaveURL(/\/plans\/new\?draft=/u, { timeout: 30_000 });
    });

    await test.step('the editor opens on the course, with the state’s words', async () => {
      await expect(list(page)).toHaveValue('texas');
      const place = page.getByLabel(t('planner.listGradeOrCourse'), { exact: true });
      await expect(place).toHaveValue('Algebra1');
      const math = t('planner.subjectStandards', { subject: t('assistant.subject_math') });
      const box = page.getByLabel(math, { exact: true });
      await expect(box).toHaveValue('TEKS.Math.Algebra1.1.A');
      await expect(
        page.getByText('apply mathematics to problems arising in everyday life', { exact: false }),
      ).toBeVisible();
      await page
        .getByRole('button', { name: `${t('planner.prChoose')}: ${t('assistant.subject_math')}` })
        .click();
      const picker = page.getByRole('dialog');
      await picker.getByRole('checkbox', { name: /TEKS\.Math\.Algebra1\.5\.A/u }).check();
      await picker.getByRole('button', { name: t('planner.prAdd') }).click();
      await expect(box).toHaveValue('TEKS.Math.Algebra1.1.A, TEKS.Math.Algebra1.5.A');
      expect(await axe(page)).toEqual([]);
      await page.getByRole('button', { name: t('planner.save') }).click();
      await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/u);
      await expect(box).toHaveValue('TEKS.Math.Algebra1.1.A, TEKS.Math.Algebra1.5.A');
      await expect(place).toHaveValue('Algebra1');
    });

    await test.step('a worksheet cites the state’s codes', async () => {
      await page.goto(`/${locale}/app/assistant`);
      const form = page.getByRole('form', { name: t('assistant.title') });
      await form.getByLabel(t('assistant.topic')).fill('Fractions');
      await form.getByRole('button', { name: t('assistant.submit') }).click();
      await expect(page.locator('article.generated')).toContainText('Standard: TEKS.Math.4.1.A', {
        timeout: 30_000,
      });
    });

    await test.step('the standards page shows the list by grade and course', async () => {
      await page.goto(`/${locale}/app/standards`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('standards.texasTitle'));
      await expect(page.getByRole('link', { name: texas })).toHaveAttribute('aria-current', 'page');
      await page.getByLabel(t('standards.subject'), { exact: true }).selectOption('science');
      await page.getByRole('button', { name: t('standards.show') }).click();
      const grade = page.getByLabel(t('planner.listGradeOrCourse'), { exact: true });
      await grade.selectOption({ label: 'Biology' });
      await page.getByRole('button', { name: t('standards.show') }).click();
      await expect(page.getByTestId('standards-list')).toContainText('TEKS.Science.Biology.5.A');
      await expect(grade).toHaveValue('Biology');
      expect(await axe(page)).toEqual([]);
    });

    await test.step('the screens fit a small phone', async () => {
      await page.setViewportSize({ width: 320, height: 640 });
      for (const path of [
        'settings',
        'plans/draft',
        'standards?set=texas&grade=PFLEconomics&subject=social_studies',
      ]) {
        await page.goto(`/${locale}/app/${path}`);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        if (path === 'settings') await state.selectOption('NM');
        if (path === 'plans/draft') {
          await page.getByLabel(t('drafts.grade'), { exact: true }).selectOption('12');
          await expect(course(page)).toBeVisible();
        }
        const wider = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(wider, path).toBeLessThanOrEqual(0);
      }
    });
  });

  // Washington, New Jersey and Montana work as Texas does, with the subjects each state has; a
  // state without a list says so and offers US Common Core or the school's own codes.
  test(`more states bring their own standards (${locale})`, async ({ page }) => {
    test.setTimeout(180_000);
    await signUp(page, locale, uniqueEmail('more-states'));
    const school = page.getByRole('region', { name: t('settings.school') });
    const finder = school.getByRole('region', { name: t('stateFinder.title') });
    const main = school.getByLabel(t('settings.standardsList'), { exact: true });
    const choose = async (code: 'WA' | 'NJ' | 'MT' | 'FL', list: string, button: string) => {
      await page.goto(`/${locale}/app/settings`);
      await finder.getByLabel(t('stateFinder.label'), { exact: true }).selectOption(code);
      await expect(finder.getByRole('link', { name: t('stateFinder.upload') })).toBeVisible();
      await finder.getByRole('button', { name: button }).click();
      await expect(main).toHaveValue(list);
      await expect(school.getByText(t('settings.saved'))).toBeVisible();
    };
    const lookUp = async (list: string, title: string, query: string, code: string) => {
      await page.goto(`/${locale}/app/standards?set=${list}&${query}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
      await expect(
        page.getByTestId('standards-list').getByText(code, { exact: true }),
      ).toBeVisible();
      expect(await axe(page)).toEqual([]);
    };

    await test.step('Washington: high school math asks for the course', async () => {
      await choose('WA', 'washington', t('stateFinder.use'));
      await page.goto(`/${locale}/app/plans/draft`);
      const form = page.getByRole('form', { name: t('drafts.title') });
      await form.getByLabel(t('drafts.grade'), { exact: true }).selectOption('9');
      await course(page).selectOption({ label: 'Algebra 1' });
      await form.getByLabel(t('drafts.topic'), { exact: true }).fill('Linear equations');
      await form.getByRole('button', { name: t('drafts.submit') }).click();
      await expect(page).toHaveURL(/\/plans\/new\?draft=/u, { timeout: 30_000 });
      const place = page.getByLabel(t('planner.listGradeOrCourse'), { exact: true });
      await expect(place).toHaveValue('Algebra1');
      // Several courses share these codes: the saved plan asks for the course, never a wrong one.
      await page.getByRole('button', { name: t('planner.save') }).click();
      await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/u);
      const subject = page.getByLabel(t('planner.listSubject'), { exact: true });
      await expect(subject).toHaveValue('math');
      await expect(place).toHaveValue('');
      const title = t('standards.washingtonTitle');
      await lookUp('washington', title, 'subject=social_studies&grade=7', 'C1.6-8.2');
    });

    await test.step('New Jersey: a worksheet cites its codes', async () => {
      await choose('NJ', 'new_jersey', t('stateFinder.use'));
      await page.goto(`/${locale}/app/assistant`);
      const form = page.getByRole('form', { name: t('assistant.title') });
      await form.getByLabel(t('assistant.topic')).fill('Fractions');
      await form.getByRole('button', { name: t('assistant.submit') }).click();
      await expect(page.locator('article.generated')).toContainText('Standard: 4.OA.A.1', {
        timeout: 30_000,
      });
      const title = t('standards.new_jerseyTitle');
      await lookUp('new_jersey', title, 'subject=ela&grade=K', 'L.RF.K.2.A');
    });

    await test.step('Montana: computer science is under technology', async () => {
      await choose('MT', 'montana', t('stateFinder.use'));
      const title = t('standards.montanaTitle');
      await lookUp('montana', title, 'subject=technology&grade=K', 'CS.AP.K.1');
    });

    await test.step('a state without a list: US Common Core in one press', async () => {
      await choose('FL', 'common_core', t('stateFinder.useCommonCore'));
      await expect(finder.getByRole('status')).toContainText(t('stateFinder.usesCommonCore'));
    });
  });
}
