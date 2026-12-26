import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp, openFromMenu, openMore } from './helpers.ts';

/** AI slides (the local stand-in: four slides, a quick check last), kept; returns their page. */
async function draftSlides(page: Page, locale: Locale): Promise<string> {
  const t = createTranslator(locale);
  await openFromMenu(page, locale, t('nav.presentations'));
  await page.getByRole('link', { name: t('presentations.generate') }).click();
  const form = page.getByRole('form', { name: t('presentations.generate') });
  await form.getByLabel(t('assistant.topic'), { exact: true }).fill('Volcanes');
  await openMore(form);
  await form.getByLabel(t('presentations.slideCount')).fill('4');
  await form.getByRole('button', { name: t('presentations.draftSubmit') }).click();
  await page.getByRole('button', { name: t('presentations.keep') }).click({ timeout: 30_000 });
  await expect(page.getByRole('form', { name: t('presentations.edit') })).toBeVisible();
  return new URL(page.url()).pathname;
}

/** A student's own browser: enter the PIN, tap their name. */
async function joinAs(browser: Browser, locale: Locale, pin: string, name: string) {
  const t = createTranslator(locale);
  const student = await (await browser.newContext()).newPage();
  await student.goto(`/${locale}/play`);
  await student.getByLabel(t('play.pin')).fill(pin);
  await student.getByRole('button', { name: t('play.join') }).click();
  await student.getByRole('button', { name, exact: true }).click();
  return student;
}

/** Draws a short line on the drawing board. */
async function scribble(student: Page) {
  const board = await student.getByTestId('drawing-board').boundingBox();
  if (board === null) throw new Error('The drawing board is not on screen.');
  const { x, y, width, height } = board;
  await student.mouse.move(x + width * 0.2, y + height * 0.5);
  await student.mouse.down();
  for (let step = 1; step <= 8; step += 1) {
    await student.mouse.move(x + width * (0.2 + step * 0.07), y + height * (0.5 - step * 0.03));
  }
  await student.mouse.up();
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a teacher presents live; two students draw and answer a quick check; the answers page shows who said what (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(150_000);
    await signUp(page, locale);
    await classWithStudents(page, locale);
    const deck = await draftSlides(page, locale);
    // The card explains the steps and how many slides students can answer on.
    const card = page.locator('#live-lessons');
    await expect(card.getByText(t('lessons.step3'))).toBeVisible();
    await expect(card.getByText(t('lessons.questionCount', { count: 1 }))).toBeVisible();

    // Slide 3 becomes a drawing activity.
    const editor = page.getByRole('form', { name: t('presentations.edit') });
    await editor.getByRole('button', { name: /Slide 3/ }).click();
    await editor.getByLabel(t('presentations.activityKind')).selectOption('draw');
    await editor.getByLabel(t('presentations.activityPrompt')).fill('Draw a volcano');
    await editor.getByRole('button', { name: t('presentations.save') }).click();
    await expect(
      page.getByRole('status').filter({ hasText: t('presentations.saved') }),
    ).toBeVisible();

    const live = page.getByRole('form', { name: t('lessons.presentLive') });
    await live.getByLabel(t('live.class')).selectOption({ label: 'Historia 6' });
    await live.getByRole('button', { name: t('lessons.presentLive') }).click();
    await expect(page).toHaveURL(/\/app\/lessons\/[^/]+$/u);
    const pin = (await page.getByTestId('lesson-pin').textContent()) ?? '';
    expect(pin).toMatch(/^\d{6}$/u);

    const ana = await joinAs(browser, locale, pin, 'Ana');
    const ben = await joinAs(browser, locale, pin, 'Ben');
    await expect(ana.getByText(t('lessons.waiting'))).toBeVisible();
    // The lobby tells students what to do; the text around the link is the same in any setup.
    const [, afterLink = ''] = t('lessons.lobbyHow', { url: '§' }).split('§');
    await expect(page.getByText(afterLink)).toBeVisible();
    await expect(page.getByText(t('lessons.joined', { count: 2 }))).toBeVisible();
    // Names stay off the big screen until the teacher turns them on.
    await expect(page.getByRole('list', { name: t('lessons.joined', { count: 2 }) })).toHaveCount(
      0,
    );
    expect(
      await new AxeBuilder({ page: ana }).withTags(['wcag2a', 'wcag2aa']).analyze(),
    ).toMatchObject({ violations: [] });

    await page.getByRole('button', { name: t('lessons.start') }).click();
    await expect(ana.getByText(t('lessons.lookUp'))).toBeVisible();
    await expect(page.getByText(t('lessons.regularSlide'))).toBeVisible();
    // The controls stay on screen however far the teacher scrolls.
    await page.mouse.wheel(0, 3000);
    await expect(page.getByRole('button', { name: t('presentations.next') })).toBeInViewport();
    await expect(page.getByRole('button', { name: t('lessons.end') })).toBeInViewport();
    await page.getByRole('button', { name: t('presentations.next') }).click();
    await expect(
      page.getByText(t('presentations.position', { number: 2, total: 4 })),
    ).toBeVisible();
    // The arrow keys move the lesson too.
    await page.locator('body').press('ArrowRight');

    // Slide 3: Ana draws, and is told how.
    await expect(ana.getByRole('heading', { name: 'Draw a volcano' })).toBeVisible();
    await expect(ana.getByText(t('lessons.how_draw'))).toBeVisible();
    await expect(page.getByText(t('lessons.questionSlide'))).toBeVisible();
    await scribble(ana);
    await ana.getByRole('button', { name: t('lessons.send') }).click();
    await expect(ana.getByText(t('lessons.sent'))).toBeVisible();
    await expect(page.getByText(t('lessons.answered', { answered: 1, total: 2 }))).toBeVisible();

    // Slide 4: the quick check. Students never see the right answer before results are shown.
    await page.getByRole('button', { name: t('presentations.next') }).click();
    await expect(ana.getByRole('button', { name: 'A. First point' })).toBeVisible();
    // Until results are shown, a quick check reaches students like a poll, so it gives nothing away.
    await expect(ana.getByText(t('lessons.how_poll'))).toBeVisible();
    await expect(ana.getByText(t('lessons.rightAnswer'))).toHaveCount(0);
    await ana.getByRole('button', { name: 'A. First point' }).click();
    await ben.getByRole('button', { name: 'B. Second point' }).click();
    await expect(page.getByText(t('lessons.answered', { answered: 2, total: 2 }))).toBeVisible();

    await page.getByRole('button', { name: t('lessons.lock') }).click();
    await expect(ben.getByText(t('lessons.locked'))).toBeVisible();
    await expect(ben.getByRole('button', { name: 'A. First point' })).toBeDisabled();

    await page.getByRole('button', { name: t('lessons.showResults') }).click();
    const results = ana.getByRole('region', { name: t('lessons.results') });
    await expect(results).toContainText(t('lessons.rightAnswer'));
    await expect(results).toContainText(t('lessons.countPercent', { count: 1, percent: 50 }));

    await page.getByRole('button', { name: t('lessons.showNames') }).click();
    await page.getByRole('button', { name: t('live.remove', { name: 'Ben' }) }).click();
    await expect(ben.getByText(t('lessons.removed'))).toBeVisible();
    await expect(page.getByText(t('lessons.joined', { count: 1 })).first()).toBeVisible();

    await page.getByRole('button', { name: t('lessons.end') }).click();
    await expect(ana.getByText(t('lessons.ended'))).toBeVisible();
    await page.getByRole('link', { name: t('lessons.seeResults') }).click();
    await expect(page.getByText(t('lessons.privateNote'))).toBeVisible();
    const answers = page.getByRole('table', { name: t('lessons.answersBy') });
    await expect(answers.getByRole('row', { name: /Ana/u }).first()).toBeVisible();
    await expect(answers.getByRole('row').filter({ hasText: 'B. Second point ✗' })).toContainText(
      'Ben',
    );
    await expect(
      page.getByRole('img', { name: t('lessons.drawingBy', { name: 'Ana' }) }),
    ).toBeVisible();

    // The AI's draft of what the class misunderstood: numbers for the AI, first names for the
    // teacher. Ben, who joined second, missed the quick check on slide 4.
    await page
      .getByRole('form', { name: t('lessons.summaryTitle') })
      .getByRole('button', { name: t('lessons.summaryButton') })
      .click();
    await expect(page.getByText(t('lessons.summaryDraftNote'))).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(t('lessons.onSlide', { n: 4 }))).toBeVisible();
    await expect(
      page
        .getByRole('list', { name: t('lessons.whichStudents') })
        .getByText(t('lessons.studentNamed', { n: 2, name: 'Ben' })),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: t('lessons.understood') })).toBeVisible();
    expect(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).toMatchObject({
      violations: [],
    });

    await page.goto(deck);
    const past = page.locator('#live-lessons');
    await expect(past.getByText(t('lessons.status_ended'))).toBeVisible();
  });
}
