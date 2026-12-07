import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { signUp } from './helpers.ts';

// The worker picks up the search within a minute or so.
const findWaitMs = 120_000;

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** Asks the assistant (the worker's scripted stand-in) for a worksheet; returns its page. */
async function writeWorksheet(page: Page, locale: Locale, topic: string): Promise<string> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/assistant`);
  const form = page.getByRole('form', { name: t('assistant.title') });
  await form.getByLabel(t('assistant.type')).selectOption('worksheet');
  await form.getByLabel(t('assistant.topic')).fill(topic);
  await form.getByRole('button', { name: t('assistant.submit') }).click();
  await expect(page).toHaveURL(/\/assistant\/[^/]+$/, { timeout: 30_000 });
  await expect(page).not.toHaveURL(/\/jobs\//);
  return new URL(page.url()).pathname;
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a worksheet is ready as it is; sources are optional, then shared for the same topic (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await signUp(page, locale);
    // A topic no other run has searched, so this search is fresh.
    const topic = `Photosynthesis ${randomUUID().slice(0, 8)}`;
    const path = await writeWorksheet(page, locale, topic);

    // Ready to use, with the optional button and the month's allowance.
    await expect(page.getByText(t('sources.ready'))).toBeVisible();
    await expect(page.getByText(t('sources.hint', { left: 20, total: 20 }))).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await page.getByRole('button', { name: t('sources.add') }).click();

    const sources = page.getByRole('region', { name: t('sources.title'), exact: true });
    await expect(async () => {
      await page.reload();
      await expect(sources).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: findWaitMs, intervals: [5000] });
    // The stand-in finds two pages, on Britannica and Khan Academy, with real links.
    await expect(sources.getByRole('link')).toHaveCount(2);
    await expect(sources.getByRole('link').first()).toHaveAttribute(
      'href',
      /^https:\/\/www\.britannica\.com\//u,
    );
    await expect(page.getByRole('button', { name: t('sources.add') })).toHaveCount(0);
    expect(await axe(page)).toEqual([]);

    // They print with the worksheet.
    await page.goto(`${path}/print`);
    await expect(page.getByRole('region', { name: t('sources.title'), exact: true })).toBeVisible();

    // A second worksheet on the same topic gets the same sources at once, without a search.
    await writeWorksheet(page, locale, topic);
    await page.getByRole('button', { name: t('sources.add') }).click();
    await expect(page.getByRole('region', { name: t('sources.title'), exact: true })).toBeVisible();
    await expect(
      page.getByRole('region', { name: t('sources.title'), exact: true }).getByRole('link'),
    ).toHaveCount(2);
  });
}
