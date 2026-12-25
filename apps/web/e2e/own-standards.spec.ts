import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { choosePlanFormat, signUp, uniqueEmail, openFromMenu } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const noSideScroll = async (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

const header = 'Code\tDescription\tSubject\tGrade\tCategory';
const good = [
  'REL.3.1\tNombra los siete sacramentos\tReligión\t3\t',
  'REL.3.2\tLee relatos bíblicos y los cuenta en orden\tReligion\t3 a 5\tReading',
];

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });
  const page_ = `/${locale}/app/standards/own`;

  /** Adds the school's list the short way, for the tests about using it. */
  async function addList(page: Page, name: string) {
    await page.goto(page_);
    await field(page, t('ownStandards.name')).fill(name);
    await field(page, t('ownStandards.text')).fill([header, ...good].join('\n'));
    await page.getByRole('button', { name: t('ownStandards.check') }).click();
    await field(page, t('ownStandards.allowed')).check();
    await page.getByRole('button', { name: t('ownStandards.save') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
  }

  // Step 4.3B gate: a school adds its own list, checked row by row, and everything uses it.
  test(`a school adds its own standards, with every problem shown first (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale, uniqueEmail('own'));
    // The way in: the school's curriculum in the menu, then the standards lists.
    const menu = page.getByRole('link', { name: t('curriculum.link'), exact: true });
    await openFromMenu(page, locale, t('curriculum.link'));
    await page.getByRole('link', { name: t('ownStandards.allLists') }).click();
    await expect(menu).toHaveAttribute('aria-current', 'page');
    await page.getByRole('link', { name: t('ownStandards.add') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('ownStandards.title'));
    const check = page.getByRole('button', { name: t('ownStandards.check') });
    await expect(check).toBeDisabled();
    expect(await axe(page)).toEqual([]);

    // A list without its columns says which.
    const list = field(page, t('ownStandards.text'));
    await list.fill('Code,Description\nA.1,Text');
    await check.click();
    await expect(
      page.getByText(
        t('ownStandards.columnsMissing', {
          columns: `${t('ownStandards.col_subject')}, ${t('ownStandards.col_grade')}`,
        }),
      ),
    ).toBeVisible();

    // Rows with problems come first, each with what to do; the list cannot be saved yet.
    const bad = ['REL 3 9\tCon espacios\tReligion\t3\t', 'REL.3.8\tFecha\tReligion\t5-Mar\t'];
    await list.fill([header, ...good, ...bad].join('\n'));
    await check.click();
    await expect(page.getByText(t('ownStandards.fix', { count: 2 }))).toBeVisible();
    const rows = page
      .getByRole('table', { name: t('ownStandards.rowsHeading') })
      .locator('tbody tr');
    await expect(rows).toHaveCount(4);
    await expect(rows.nth(0)).toContainText(t('ownStandards.problem_code_spaces'));
    await expect(rows.nth(1)).toContainText(t('ownStandards.problem_grade_date'));
    await expect(rows.nth(2)).toContainText(t('ownStandards.good'));
    const save = page.getByRole('button', { name: t('ownStandards.save') });
    await expect(save).toHaveCount(0);
    expect(await axe(page)).toEqual([]);

    // The same list from a file, as Excel's older CSV saves it (not UTF-8).
    await page.getByLabel(t('ownStandards.file')).setInputFiles({
      name: 'lista.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from([header, ...good].join('\r\n').replaceAll('\t', ';'), 'latin1'),
    });
    await expect(list).toHaveValue(/Religión/u);
    await check.click();
    await expect(page.getByText(t('ownStandards.ready', { count: 2 }))).toBeVisible();

    // The name and the confirmation are both needed, and what was typed stays.
    await save.click();
    await expect(page.getByText(t('errors.required')).first()).toBeVisible();
    await field(page, t('ownStandards.name')).fill('Religión Riverside');
    await save.click();
    await expect(page.getByText(t('ownStandards.allowedRequired'))).toBeVisible();
    await field(page, t('ownStandards.allowed')).check();
    expect(await axe(page)).toEqual([]);
    await save.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Religión Riverside');
    await expect(page.getByRole('status')).toContainText(t('ownStandards.saved'));
    await expect(page.getByTestId('standards-list')).toContainText('Nombra los siete sacramentos');
    await expect(page.getByText(t('ownStandards.count', { count: 2 }))).toBeVisible();
    expect(await axe(page)).toEqual([]);

    // Grade 4 has only the standard for grades 3 to 5.
    await field(page, t('standards.grade')).selectOption('4');
    await page.getByRole('button', { name: t('standards.show') }).click();
    await expect(page.getByTestId('standards-list')).not.toContainText('REL.3.1');
    await expect(page.getByTestId('standards-list')).toContainText('REL.3.2');

    await page.setViewportSize({ width: 320, height: 640 });
    expect(await noSideScroll(page)).toBe(true);
    await page.setViewportSize({ width: 1280, height: 720 });

    // Removing it goes back to the built-in lists, and the page offers to add one again.
    await page.getByText(t('ownStandards.remove'), { exact: true }).click();
    await page.getByRole('button', { name: t('ownStandards.removeConfirm') }).click();
    await expect(page.getByRole('status')).toHaveText(t('ownStandards.removed'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('ownStandards.title'));
  });

  test(`the AI, plans and games work with the school’s own list (${locale})`, async ({ page }) => {
    test.setTimeout(240_000);
    const name = 'Religión Riverside';
    await signUp(page, locale, uniqueEmail('own-ai'));

    // Not offered until the school adds it.
    await page.goto(`/${locale}/app/settings`);
    const school = page.getByRole('region', { name: t('settings.school') });
    const main = school.getByLabel(t('settings.standardsList'), { exact: true });
    await expect(main).toHaveValue('common_core');
    await expect(main.locator('option[value="own"]')).toHaveCount(0);
    await addList(page, name);
    await page.getByRole('link', { name: t('ownStandards.makeMain') }).click();
    await main.selectOption({ label: name });
    await school.getByRole('button', { name: t('settings.save') }).click();
    await expect(school.getByRole('status')).toHaveText(t('settings.saved'));
    // The box still shows what was saved.
    await expect(main).toHaveValue('own');

    await test.step('a drafted plan, in the right boxes and with what each code says', async () => {
      await page.goto(`/${locale}/app/plans/draft`);
      const form = page.getByRole('form', { name: t('drafts.title') });
      await expect(form.getByLabel(t('planner.standardsList'), { exact: true })).toHaveValue('own');
      await form
        .getByLabel(t('drafts.subject'), { exact: true })
        .selectOption({ label: t('assistant.subject_religion') });
      await form.getByLabel(t('drafts.grade'), { exact: true }).selectOption('3');
      await form.getByLabel(t('drafts.topic'), { exact: true }).fill('Los sacramentos');
      await form.getByRole('button', { name: t('drafts.submit') }).click();
      await expect(page).toHaveURL(/\/plans\/new\?draft=/u, { timeout: 30_000 });

      await expect(field(page, t('planner.standardsList'))).toHaveValue('own');
      await expect(field(page, t('planner.listSubject'))).toHaveValue('religion');
      await expect(field(page, t('planner.listGrade'))).toHaveValue('3');
      // The list's box is named after the subject and comes first.
      const uncategorised = field(
        page,
        t('planner.subjectStandards', { subject: t('assistant.subject_religion') }),
      );
      await expect(uncategorised).toHaveValue('REL.3.1');
      const notes = page.locator('.plan-standards .code-notes');
      await expect(notes).toContainText('Nombra los siete sacramentos');
      await expect(field(page, t('planner.standards'))).toBeHidden();
      expect(await axe(page)).toEqual([]);

      // The list's own category has its codes to choose from.
      const reading = t('planner.domain_reading');
      await page.getByRole('button', { name: `${t('planner.prChoose')}: ${reading}` }).click();
      const dialog = page.getByRole('dialog', {
        name: t('planner.ownChooseFor', { category: reading }),
      });
      await dialog.getByRole('checkbox', { name: /^REL\.3\.2 /u }).check();
      await dialog.getByRole('button', { name: t('planner.prAdd') }).click();
      await expect(field(page, reading)).toHaveValue('REL.3.2');
      await expect(notes.nth(1)).toContainText('Lee relatos bíblicos');

      await page.getByRole('button', { name: t('planner.save') }).click();
      await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/u);
      await expect(field(page, t('planner.listSubject'))).toHaveValue('religion');
      await page.getByRole('link', { name: t('planner.print') }).click();
      await expect(page).toHaveURL(/\/print$/u);
      const printed = new URL(page.url()).pathname;
      await choosePlanFormat(page, locale, 'simple');
      await page.goto(printed);
      await expect(page.getByTestId('print-standards')).toContainText(
        'Nombra los siete sacramentos',
      );
    });

    await test.step('a worksheet and a game', async () => {
      await page.goto(`/${locale}/app/assistant`);
      const form = page.getByRole('form', { name: t('assistant.title') });
      await form.getByLabel(t('assistant.subject'), { exact: true }).selectOption('religion');
      await form.getByLabel(t('assistant.grade'), { exact: true }).selectOption('3');
      await form.getByLabel(t('assistant.topic'), { exact: true }).fill('Sacramentos');
      await form.getByRole('button', { name: t('assistant.submit') }).click();
      await expect(page.locator('article.generated')).toContainText('Standard: REL.3.1', {
        timeout: 30_000,
      });

      await page.goto(`/${locale}/app/games`);
      const games = page.getByRole('form', { name: t('games.aiTitle') });
      await games.getByLabel(t('games.subject'), { exact: true }).selectOption('religion');
      await games.getByLabel(t('games.grade'), { exact: true }).selectOption('3');
      await games.getByLabel(t('games.topic'), { exact: true }).fill('Sacramentos');
      await games.getByRole('button', { name: t('games.generate') }).click();
      const first = page.getByRole('group', {
        name: t('games.builderLegend_questions', { number: 1 }),
      });
      await expect(first.getByLabel(t('games.builderStandards'), { exact: true })).toHaveValue(
        'REL.3.1',
        { timeout: 30_000 },
      );
    });

    // Without the list, the school is back on Common Core and its plan keeps its codes.
    await page.goto(page_);
    await page.getByText(t('ownStandards.remove'), { exact: true }).click();
    await page.getByRole('button', { name: t('ownStandards.removeConfirm') }).click();
    await expect(page.getByRole('status')).toHaveText(t('ownStandards.removed'));
    await page.goto(`/${locale}/app/settings`);
    await expect(main).toHaveValue('common_core');
    await page.goto(`/${locale}/app/plans`);
    await page.getByRole('link', { name: 'Los sacramentos' }).first().click();
    await expect(page.locator('input[name="w0.domain.other"]')).toHaveValue('REL.3.1');
  });
}
