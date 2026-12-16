import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { signUp } from './helpers.ts';

const sections = [
  'bigPicture',
  'modes',
  'make',
  'own',
  'live',
  'homework',
  'grading',
  'see',
  'faq',
];

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`the games guide explains every part of the games, with a one-page summary (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/help`);
    await page.getByRole('link', { name: t('gamesGuide.helpLink') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('gamesGuide.title'));

    // The contents list jumps to each section.
    const contents = page.getByRole('navigation', { name: t('gamesGuide.contents') });
    for (const id of sections) {
      const title = t(`gamesGuide.${id}Title` as 'gamesGuide.bigPictureTitle');
      await expect(contents.getByRole('link', { name: title })).toHaveAttribute('href', `#${id}`);
      await expect(page.getByRole('heading', { level: 2, name: title })).toBeVisible();
    }

    // The modes table: all 11, with practice and live marked.
    const modes = page.getByRole('table', { name: t('gamesGuide.modesTitle') });
    await expect(modes.getByRole('row')).toHaveCount(12);
    const quiz = modes.getByRole('row', { name: t('gameModes.quiz'), exact: false }).first();
    await expect(quiz).toContainText(t('games.kind_questions'));
    const memory = modes.getByRole('row').filter({ hasText: t('gameModes.memory') });
    await expect(memory.getByRole('cell').nth(2)).toHaveText(t('gamesGuide.no'));

    // Screens from the product tour illustrate the steps.
    await expect(page.getByRole('img', { name: t('demo.steps.homework.alt') })).toBeVisible();

    // A common question opens to its answer.
    await page.getByText(t('gamesGuide.q4')).click();
    await expect(page.getByText(t('gamesGuide.a4'))).toBeVisible();

    await page.getByRole('link', { name: t('gamesGuide.summaryLink') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('gamesGuide.summaryTitle'));
    await expect(page.getByRole('button', { name: t('attendance.print') })).toBeVisible();
    await expect(page.getByRole('table', { name: t('gamesGuide.modesTitle') })).toBeVisible();
    await expect(page.getByText(t('gamesGuide.rule3'))).toBeVisible();
  });

  test(`the games and live pages link to the games guide (${locale})`, async ({ page }) => {
    await signUp(page, locale);
    for (const path of ['games', 'live']) {
      await page.goto(`/${locale}/app/${path}`);
      await expect(page.getByRole('link', { name: t('gamesGuide.appLink') })).toHaveAttribute(
        'href',
        `/${locale}/help/games`,
      );
    }
  });
}
