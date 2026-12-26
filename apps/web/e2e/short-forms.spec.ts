import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { openFold, openMore, signUp, uniqueEmail } from './helpers.ts';

// Buttons fade to their new color after a click; the contrast checks need them settled.
test.use({ reducedMotion: 'reduce' });

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const fitsAPhone = async (page: Page) => {
  const wider = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wider, page.url()).toBeLessThanOrEqual(0);
};

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const app = `/${locale}/app`;

  test(`long forms start short, with the rest under More options (${locale})`, async ({ page }) => {
    test.setTimeout(120_000);
    await signUp(page, locale, uniqueEmail('short'));
    const more = page.locator('details.more-options');
    /** The boxes and menus a teacher sees in a form before opening anything. */
    const seen = async (form: string) =>
      page
        .getByRole('form', { name: t(form as 'games.aiTitle') })
        .locator('input:not([type=hidden]):visible, select:visible, textarea:visible')
        .count();
    for (const [path, form, atMost] of [
      ['assistant', 'assistant.title', 4],
      ['games', 'games.aiTitle', 4],
      ['rubrics', 'rubrics.aiDraft', 3],
      ['plans/draft', 'drafts.title', 6],
      ['presentations/draft', 'presentations.generate', 3],
    ] as const) {
      await page.goto(`${app}/${path}`);
      expect(await seen(form), path).toBeLessThanOrEqual(atMost);
      await expect(more.first().locator('summary')).toContainText(t('nextStep.moreOptions'));
      expect(await axe(page), path).toEqual([]);
      await openMore(page);
      expect(await seen(form), path).toBeGreaterThan(atMost);
      expect(await axe(page), path).toEqual([]);
      await page.setViewportSize({ width: 320, height: 640 });
      await fitsAPhone(page);
      await page.setViewportSize({ width: 1280, height: 720 });
    }

    // A game made by hand is one tap away, and its first card asks only for a question.
    await page.goto(`${app}/games`);
    const byHand = page.getByRole('form', { name: t('games.newGame') });
    await expect(byHand).toBeHidden();
    await openFold(page, t('games.byHand'));
    await expect(byHand.getByLabel(t('games.builderQuestion'), { exact: true })).toBeVisible();
    await expect(byHand.getByLabel(t('games.pictureAdd'))).toBeHidden();
    expect(await axe(page)).toEqual([]);
  });

  test(`a mistake or a filled box inside More options is never hidden (${locale})`, async ({
    page,
  }) => {
    await signUp(page, locale, uniqueEmail('shown'));
    // Too many questions, then the section closed: the refused form opens it on the mistake.
    await page.goto(`${app}/assistant`);
    const form = page.getByRole('form', { name: t('assistant.title') });
    await form.getByLabel(t('assistant.type')).selectOption('quiz');
    await form.getByLabel(t('assistant.topic')).fill('Fractions');
    await openMore(form);
    await form.getByLabel(t('assistant.questionCount')).fill('101');
    await form.locator('details.more-options > summary').click();
    await expect(form.getByLabel(t('assistant.questionCount'))).toBeHidden();
    await form.getByRole('button', { name: t('assistant.submit') }).click();
    await expect(form.getByText(t('errors.outOfRangeBetween', { min: 1, max: 100 }))).toBeVisible();

    // Texas high school goes by course: choosing grade 9 opens the section to ask which one.
    await page.goto(`${app}/assistant`);
    await openMore(form);
    await form.getByLabel(t('planner.standardsList'), { exact: true }).selectOption('texas');
    await form.locator('details.more-options > summary').click();
    const course = form.getByLabel(t('planner.course'), { exact: true });
    await expect(course).toHaveCount(0);
    await form.getByLabel(t('assistant.grade')).selectOption('9');
    await expect(course).toBeVisible();

    // A saved plan with a unit and expectations opens with both in sight; an empty one, short.
    await page.goto(`${app}/plans/new?kind=weekly&start=2026-11-02`);
    const unit = page.getByLabel(t('planner.unit'));
    const expectations = page.getByLabel(t('planner.expectations'), { exact: true });
    await expect(unit).toBeHidden();
    await expect(expectations).toBeHidden();
    await openMore(page);
    await unit.fill('Unit 3');
    await expectations.fill('Read every day');
    await page.getByRole('button', { name: t('planner.save') }).click();
    await expect(page).toHaveURL(/\/plans\/[^/?]+\?saved=1$/u);
    await expect(unit).toBeVisible();
    await expect(expectations).toBeVisible();
    expect(await axe(page)).toEqual([]);
  });
}
