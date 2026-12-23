import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { signUp, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** The first Puerto Rico code for grade 4 math, which the scripted stand-in cites. */
const prCode = '4.N.1';
const spanishCode = /^3\.(?:AO|LF|LL|LI|E|L)\./u;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const list = (page: Page) => page.getByLabel(t('planner.standardsList'), { exact: true });

  // Step 4.3A gate: the school chooses its main standards list once; every AI form starts on it,
  // the AI's codes come from it and land in the right plan category, and a teacher can still
  // choose another list on a form.
  test(`the AI follows the school's standards list (${locale})`, async ({ page }) => {
    test.setTimeout(240_000);
    await signUp(page, locale, uniqueEmail('standards'));

    // Until the school chooses, everything starts on Common Core.
    await page.goto(`/${locale}/app/plans/draft`);
    await expect(list(page)).toHaveValue('common_core');

    await page.goto(`/${locale}/app/settings`);
    const school = page.getByRole('region', { name: t('settings.school') });
    const main = school.getByLabel(t('settings.standardsList'), { exact: true });
    await expect(main).toHaveValue('common_core');
    await main.selectOption({ label: t('standards.set_puerto_rico') });
    await school.getByRole('button', { name: t('settings.save') }).click();
    await expect(school.getByRole('status')).toHaveText(t('settings.saved'));
    await page.reload();
    await expect(main).toHaveValue('puerto_rico');
    expect(await axe(page)).toEqual([]);

    await test.step('a lesson plan, with the code in its category', async () => {
      await page.goto(`/${locale}/app/plans/draft`);
      const form = page.getByRole('form', { name: t('drafts.title') });
      await expect(list(page)).toHaveValue('puerto_rico');
      await expect(form.getByText(t('planner.standardsListHint'))).toBeVisible();
      expect(await axe(page)).toEqual([]);
      await form
        .getByLabel(t('drafts.subject'), { exact: true })
        .selectOption({ label: t('assistant.subject_spanish') });
      await form.getByLabel(t('drafts.grade'), { exact: true }).selectOption('3');
      await form.getByLabel(t('drafts.topic'), { exact: true }).fill('Los cuentos');
      await form.getByRole('button', { name: t('drafts.submit') }).click();
      await expect(page).toHaveURL(/\/plans\/new\?draft=/u, { timeout: 30_000 });
      const box = page.getByLabel(t('planner.domain_listening_speaking'), { exact: true }).first();
      await expect(box).toHaveValue(spanishCode);
      await expect(page.getByLabel(t('planner.standards'), { exact: true })).toHaveValue('');
      // The editor's own code list starts on Puerto Rico too.
      await expect(list(page)).toHaveValue('pr');
      // On the subject and grade asked for, also once the plan is saved and opened again.
      const subject = page.getByLabel(t('planner.listSubject'), { exact: true });
      const grade = page.getByLabel(t('planner.listGrade'), { exact: true });
      await expect(subject).toHaveValue('spanish');
      await expect(grade).toHaveValue('3');
      const code = await box.inputValue();
      await page.getByRole('button', { name: t('planner.save') }).click();
      await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/u);
      await expect(box).toHaveValue(code);
      await expect(subject).toHaveValue('spanish');
      await expect(grade).toHaveValue('3');
    });

    await test.step('a worksheet, on the school’s list and then on another', async () => {
      const write = async (choose?: string) => {
        await page.goto(`/${locale}/app/assistant`);
        const form = page.getByRole('form', { name: t('assistant.title') });
        await expect(list(page)).toHaveValue('puerto_rico');
        if (choose !== undefined) await list(page).selectOption({ label: choose });
        await form.getByLabel(t('assistant.topic')).fill('Fracciones');
        await form.getByRole('button', { name: t('assistant.submit') }).click();
        await expect(page.locator('article.generated')).toBeVisible({ timeout: 30_000 });
      };
      await write();
      await expect(page.locator('article.generated')).toContainText(`Standard: ${prCode}`);
      await write(t('standards.set_common_core'));
      await expect(page.locator('article.generated')).toContainText('Standard: CCSS.');
    });

    await test.step('a game, its questions tagged for the teacher to check', async () => {
      await page.goto(`/${locale}/app/games`);
      const form = page.getByRole('form', { name: t('games.aiTitle') });
      await expect(list(page)).toHaveValue('puerto_rico');
      await form.getByLabel(t('games.subject'), { exact: true }).selectOption('math');
      await form.getByLabel(t('games.topic'), { exact: true }).fill('Fracciones');
      await form.getByRole('button', { name: t('games.generate') }).click();
      const first = page.getByRole('group', {
        name: t('games.builderLegend_questions', { number: 1 }),
      });
      await expect(first.getByLabel(t('games.builderStandards'), { exact: true })).toHaveValue(
        prCode,
        { timeout: 30_000 },
      );
    });

    await test.step('the standards page opens on the school’s list', async () => {
      await page.goto(`/${locale}/app/standards`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('standards.prTitle'));
      await page.getByRole('link', { name: t('standards.set_common_core') }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('standards.title'));
      await page.getByRole('button', { name: t('standards.show') }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('standards.title'));
    });

    await test.step('the forms fit a small phone', async () => {
      await page.setViewportSize({ width: 320, height: 640 });
      for (const path of ['settings', 'plans/draft', 'assistant', 'games']) {
        await page.goto(`/${locale}/app/${path}`);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const wider = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(wider, path).toBeLessThanOrEqual(0);
      }
      await page.goto(`/${locale}/app/plans/draft`);
      await page
        .getByRole('form', { name: t('drafts.title') })
        .screenshot({ path: test.info().outputPath(`draft-form-${locale}.png`) });
    });
  });
}
