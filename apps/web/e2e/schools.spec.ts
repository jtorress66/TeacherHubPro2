import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, locales } from '@thp/i18n';
import { leaderPriorities, schoolDocuments } from '../src/server/school-leaders.ts';
import { makeSuperAdmin } from './database.ts';
import { signUp } from './helpers.ts';

const accessible = async (page: Page) => {
  expect(
    (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations,
  ).toEqual([]);
};

/** Numbers as a person reads them: no thousands separators or special spaces. */
const digits = (text: string) => text.replace(/[^\d]/gu, '');

for (const locale of ['en', 'es'] as const) {
  const t = createTranslator(locale);

  test(`a school leader explores the priorities and works out an estimate (${locale})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}/use-cases/schools`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('schoolLeaders.headline'));

    const priorities = page.getByRole('region', { name: t('schoolLeaders.prioTitle') });
    for (const { title, text, alt } of leaderPriorities(locale)) {
      await priorities.getByRole('tab', { name: title }).click();
      await expect(priorities.getByRole('tabpanel')).toContainText(text);
      await expect(priorities.getByRole('img', { name: alt })).toBeVisible();
    }

    // It opens with the example, and says it is an estimate.
    const calculator = page.getByRole('region', { name: t('schoolLeaders.calcTitle') });
    const numbers = calculator.getByTestId('impact-numbers').getByRole('definition');
    await expect(calculator).toContainText(t('schoolLeaders.calcNote'));
    const shown = async () => (await numbers.allTextContents()).map(digits);
    expect(await shown()).toEqual(['2700', '81000', '1800', '45']);

    // From 100 teachers the District price applies.
    const teachers = calculator.getByLabel(t('schoolLeaders.teachers'), { exact: true });
    await teachers.fill('100');
    await expect.poll(shown).toEqual(['10800', '324000', '4800', '675']);
    await teachers.fill('6');
    await expect(calculator).toContainText(t('schoolLeaders.calcMin', { min: 10 }));
    await teachers.fill('');
    await expect(calculator).toContainText(t('schoolLeaders.calcMissing'));
    await accessible(page);

    await page.getByRole('link', { name: t('schoolLeaders.toStart') }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/enterprise$`, 'u'));
  });

  test(`a school asks for a demonstration and the team sees when (${locale})`, async ({
    page,
    browser,
  }) => {
    const stamp = randomUUID().slice(0, 8);
    await page.goto(`/${locale}/enterprise`);
    const documents = page.getByRole('region', { name: t('schoolLeaders.docsTitle') });
    await expect(documents.getByRole('link')).toHaveCount(schoolDocuments(locale).length);

    const form = page.getByRole('form', { name: t('schoolLeaders.formTitle') });
    await form.getByLabel(t('marketing.contactPage.name')).fill('Pat Rivera');
    await form.getByLabel(t('marketing.contactPage.email')).fill(`pat.${stamp}@school.edu`);
    await form.getByLabel(t('schoolLeaders.school')).fill('Riverside Elementary');
    await form.getByLabel(t('schoolLeaders.day')).fill('2020-01-15');
    await form.getByLabel(t('schoolLeaders.time')).selectOption('afternoon');
    await form.getByLabel(t('schoolLeaders.place')).fill('San Juan');
    await form.getByLabel(t('schoolLeaders.count')).fill('25');
    await form.getByRole('button', { name: t('schoolLeaders.send') }).click();
    // A day that has passed is refused, and nothing typed is lost.
    await expect(form.getByText(t('schoolLeaders.dayError'))).toBeVisible();
    await expect(form.getByLabel(t('schoolLeaders.place'))).toHaveValue('San Juan');
    await expect(form.getByLabel(t('schoolLeaders.time'))).toHaveValue('afternoon');
    await accessible(page);
    await form.getByLabel(t('schoolLeaders.day')).fill('2099-01-15');
    await form.getByRole('button', { name: t('schoolLeaders.send') }).click();
    await expect(page.getByText(t('schoolLeaders.sent'))).toBeVisible();

    const context = await browser.newContext();
    const admin = await context.newPage();
    await makeSuperAdmin(await signUp(admin, locale));
    await admin.goto(`/${locale}/app/super-admin/leads?q=${stamp}`);
    const lead = admin
      .getByRole('list', { name: t('marketing.leads.title') })
      .getByRole('listitem');
    await expect(lead).toHaveCount(1);
    await expect(lead).toContainText('Day: 2099-01-15 (Thu)');
    await expect(lead).toContainText('Time: afternoon');
    await expect(lead).toContainText(t('marketing.leads.score_high'));
    await context.close();
  });
}

test('the school and district pages fit a small phone in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const locale of locales) {
    for (const path of ['use-cases/schools', 'enterprise']) {
      await page.goto(`/${locale}/${path}`);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(over, `${locale} ${path}`).toBeLessThanOrEqual(0);
    }
  }
});
