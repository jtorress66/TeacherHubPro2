import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { signUp, uniqueEmail, openMore } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const switches = (scope: Page | Locator) =>
    scope.getByRole('group', { name: t('skills.materialSupports') });

  // Learning-differences support, part 2A gate: beside ESL, a preview school's teacher picks the
  // areas of need the AI also builds into lesson plans, worksheets, presentations and rubrics;
  // the chosen areas reach the AI, and the material comes back with that support built in.
  test(`a teacher asks AI material to support areas of need (${locale})`, async ({ page }) => {
    test.setTimeout(180_000);
    const email = await signUp(page, locale, uniqueEmail('switches'));

    // With 2.0 turned off for the school: no switches.
    await setPreviewOf(email, false);
    await page.goto(`/${locale}/app/assistant`);
    await expect(page.getByRole('form', { name: t('assistant.title') })).toBeVisible();
    await expect(switches(page)).toHaveCount(0);

    await setPreviewOf(email, true);
    for (const path of ['plans/draft', 'presentations/draft', 'rubrics']) {
      await page.goto(`/${locale}/app/${path}`);
      await openMore(page);
      await expect(switches(page)).toBeVisible();
    }

    await page.goto(`/${locale}/app/assistant`);
    const form = page.getByRole('form', { name: t('assistant.title') });
    await openMore(form);
    const group = switches(form);
    await expect(group.getByText(t('skills.materialSupportsHelp'))).toBeVisible();
    await expect(group.getByRole('checkbox')).toHaveCount(6);
    await group.getByRole('checkbox', { name: t('skills.supportArea_reading') }).check();
    await group.getByRole('checkbox', { name: t('skills.supportArea_attention') }).check();
    expect(await axe(page)).toEqual([]);
    await group.screenshot({ path: test.info().outputPath(`support-switches-${locale}.png`) });

    await form.getByLabel(t('assistant.type')).selectOption('worksheet');
    await form.getByLabel(t('assistant.topic')).fill('Fractions');
    await form.getByRole('button', { name: t('assistant.submit') }).click();
    await expect(page).toHaveURL(/\/assistant\/[^/]+$/, { timeout: 30_000 });
    await expect(page).not.toHaveURL(/\/jobs\//);
    const article = page.locator('article.generated');
    await expect(article.getByRole('heading', { name: 'Key words' })).toBeVisible();
  });
}
