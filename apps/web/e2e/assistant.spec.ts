import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { signUp, openFromMenu, openMore } from './helpers.ts';

/** Asks the assistant (the worker's scripted stand-in in tests) for a worksheet; returns its page. */
async function writeWorksheet(page: Page, locale: Locale, topic: string): Promise<string> {
  const t = createTranslator(locale);
  await page.getByRole('link', { name: t('nav.assistant'), exact: true }).click();
  const form = page.getByRole('form', { name: t('assistant.title') });
  await form.getByLabel(t('assistant.type')).selectOption('worksheet');
  await form.getByLabel(t('assistant.topic')).fill(topic);
  await openMore(form);
  await form.getByLabel(t('esl.label')).check();
  await form.getByRole('button', { name: t('assistant.submit') }).click();
  await expect(page).toHaveURL(/\/assistant\/[^/]+$/, { timeout: 30_000 });
  await expect(page).not.toHaveURL(/\/jobs\//);
  return new URL(page.url()).pathname;
}

/** Asks for slides, keeps them, and waits for the editor; returns its page. */
async function draftSlides(page: Page, locale: Locale, topic: string): Promise<string> {
  const t = createTranslator(locale);
  await openFromMenu(page, locale, t('nav.presentations'));
  await page.getByRole('link', { name: t('presentations.generate') }).click();
  const form = page.getByRole('form', { name: t('presentations.generate') });
  await form.getByLabel(t('assistant.topic'), { exact: true }).fill(topic);
  await openMore(form);
  await form.getByLabel(t('presentations.slideCount')).fill('4');
  await form.getByRole('button', { name: t('presentations.draftSubmit') }).click();
  await page.getByRole('button', { name: t('presentations.keep') }).click({ timeout: 30_000 });
  await expect(page.getByRole('form', { name: t('presentations.edit') })).toBeVisible();
  return new URL(page.url()).pathname;
}

for (const locale of ['es', 'en'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // Build step 9 gate: generate a worksheet.
  test(`a teacher writes a worksheet with the AI assistant, hears it and prints it (${locale})`, async ({
    page,
  }) => {
    await signUp(page, locale);
    const path = await writeWorksheet(page, locale, 'Fracciones');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Fracciones');
    const article = page.locator('article.generated');
    await expect(article.getByRole('heading', { name: 'Local draft' })).toBeVisible();
    await expect(article.locator('table.md-table')).toBeVisible();

    // The stand-in voice is a quarter of a second long, so the player can come and go between two
    // looks: check the audio the page is given, then that it is ready to listen again.
    const audio = page.waitForResponse((r) => /\/api\/speech\/[0-9a-f]{64}$/u.test(r.url()), {
      timeout: 30_000,
    });
    await page.getByRole('button', { name: t('speech.listen') }).click();
    const played = await audio;
    expect(played.ok()).toBe(true);
    expect(played.headers()['content-type']).toContain('audio/');
    await expect(page.getByRole('button', { name: t('speech.listen') })).toBeEnabled();

    await page.getByRole('link', { name: t('nav.assistant'), exact: true }).click();
    await expect(
      page.getByRole('link', { name: `${t('assistant.type_worksheet')}: Fracciones` }),
    ).toBeVisible();

    await page.goto(`${path}/print`);
    const printed = page.getByTestId('print-generation');
    await expect(printed.locator('table.md-table')).toBeVisible();
    expect(await printed.innerText()).not.toContain('|---|');
    // On paper, a table row or a heading is never split from what it belongs to.
    await page.emulateMedia({ media: 'print' });
    const row = printed.locator('table.md-table tr').first();
    await expect(row).toHaveCSS('break-inside', 'avoid');
    await expect(printed.locator('h3, h4, h5').first()).toHaveCSS('break-after', 'avoid');
  });

  // Build step 9 gate: generate a presentation.
  test(`a teacher makes slides with AI, edits, presents and prints them (${locale})`, async ({
    page,
  }) => {
    await signUp(page, locale);
    const path = await draftSlides(page, locale, 'Volcanes');

    const editor = page.getByRole('form', { name: t('presentations.edit') });
    await expect(editor.getByRole('listitem')).toHaveCount(5); // four slides and the add button
    await editor.getByLabel(t('presentations.slideTitle'), { exact: true }).fill('Los volcanes');
    await editor.getByLabel(t('presentations.emoji')).fill('🌋');
    await editor.getByRole('button', { name: t('presentations.save') }).click();
    await expect(
      page.getByRole('status').filter({ hasText: t('presentations.saved') }),
    ).toBeVisible();

    await page.reload();
    await expect(editor.getByLabel(t('presentations.slideTitle'), { exact: true })).toHaveValue(
      'Los volcanes',
    );

    await page.getByRole('link', { name: t('presentations.present'), exact: true }).click();
    await expect(page).toHaveURL(`${path}/present`);
    await expect(page.locator('.presenter .slide-title')).toHaveText('Los volcanes');
    await page.keyboard.press('ArrowRight');
    await expect(
      page.getByText(t('presentations.position', { number: 2, total: 4 })),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(path);

    await page.getByRole('link', { name: t('presentations.print') }).click();
    await expect(page.getByTestId('print-slides').locator('.print-slide')).toHaveCount(4);
  });

  test(`AI slides end with a quick check the teacher can turn into a poll (${locale})`, async ({
    page,
  }) => {
    await signUp(page, locale);
    await openFromMenu(page, locale, t('nav.presentations'));
    await page.getByRole('link', { name: t('presentations.generate') }).click();
    await expect(
      page
        .getByRole('form', { name: t('presentations.generate') })
        .getByLabel(t('presentations.interactive')),
    ).toBeChecked();
    const path = await draftSlides(page, locale, 'Volcanes');

    const editor = page.getByRole('form', { name: t('presentations.edit') });
    await editor.getByRole('button', { name: /Slide 4/ }).click();
    const kind = editor.getByLabel(t('presentations.activityKind'));
    await expect(kind).toHaveValue('quick_check');
    await expect(editor.locator('.slide-activity-kind')).toHaveText(
      t('presentations.activity_quick_check'),
    );

    await kind.selectOption('poll');
    await editor.getByLabel(t('presentations.activityPrompt')).fill('¿Has visto un volcán?');
    await editor.getByLabel(t('presentations.activityOptions')).fill('Sí\nNo\nEn fotos');
    await expect(editor.locator('.slide-activity-choices li')).toHaveText([
      'A. Sí',
      'B. No',
      'C. En fotos',
    ]);
    await editor.getByRole('button', { name: t('presentations.save') }).click();
    await expect(
      page.getByRole('status').filter({ hasText: t('presentations.saved') }),
    ).toBeVisible();

    await page.goto(`${path}/print`);
    const last = page.getByTestId('print-slides').locator('.print-slide').last();
    await expect(last.locator('.slide-activity-kind')).toHaveText(t('presentations.activity_poll'));
    await expect(last.locator('.slide-activity-prompt')).toHaveText('¿Has visto un volcán?');
    await expect(last.locator('.slide-activity-choices li')).toHaveCount(3);
  });

  test(`a quiz or test numbers its questions 1, 2, 3 with answer choices between them (${locale})`, async ({
    page,
  }) => {
    await signUp(page, locale);
    await page.getByRole('link', { name: t('nav.assistant'), exact: true }).click();
    const form = page.getByRole('form', { name: t('assistant.title') });
    await form.getByLabel(t('assistant.type')).selectOption({ label: t('assistant.type_quiz') });
    await form.getByLabel(t('assistant.topic')).fill('Parts of speech');
    await openMore(form);
    await form.getByLabel(t('assistant.questionCount')).fill('3');
    await form.getByRole('button', { name: t('assistant.submit') }).click();
    await expect(page).toHaveURL(/\/assistant\/[^/]+$/, { timeout: 30_000 });

    const questions = page.locator('article.generated ol');
    await expect(questions.nth(1)).toHaveAttribute('start', '2');
    await expect(questions.nth(2)).toHaveAttribute('start', '3');
  });

  test(`a refused question count keeps every choice and names the range; a long quiz is written in parts (${locale})`, async ({
    page,
  }) => {
    const other = locale === 'en' ? 'es' : 'en';
    await signUp(page, locale);
    await page.getByRole('link', { name: t('nav.assistant'), exact: true }).click();
    const form = page.getByRole('form', { name: t('assistant.title') });
    await form.getByLabel(t('assistant.type')).selectOption('quiz');
    await form.getByLabel(t('assistant.subject')).selectOption('science');
    await form.getByLabel(t('assistant.grade')).selectOption('6');
    await form.getByLabel(t('assistant.topic')).fill('The water cycle');
    await openMore(form);
    await form.getByLabel(t('assistant.difficulty')).selectOption('hard');
    await form.getByLabel(t('assistant.language')).selectOption(other);
    await form.getByLabel(t('assistant.instructions')).fill('Use local rivers');
    await form.getByLabel(t('esl.label')).check();
    const count = form.getByLabel(t('assistant.questionCount'));
    await expect(count).toHaveAttribute('max', '100');
    await count.fill('101');
    await form.getByRole('button', { name: t('assistant.submit') }).click();

    await expect(form.getByText(t('errors.outOfRangeBetween', { min: 1, max: 100 }))).toBeVisible();
    await expect(form.getByLabel(t('assistant.type'))).toHaveValue('quiz');
    await expect(form.getByLabel(t('assistant.subject'))).toHaveValue('science');
    await expect(form.getByLabel(t('assistant.grade'))).toHaveValue('6');
    await expect(form.getByLabel(t('assistant.topic'))).toHaveValue('The water cycle');
    await expect(form.getByLabel(t('assistant.difficulty'))).toHaveValue('hard');
    await expect(form.getByLabel(t('assistant.language'))).toHaveValue(other);
    await expect(form.getByLabel(t('assistant.instructions'))).toHaveValue('Use local rivers');
    await expect(form.getByLabel(t('esl.label'))).toBeChecked();
    await expect(count).toHaveValue('101');

    await count.fill('30');
    await form.getByRole('button', { name: t('assistant.submit') }).click();
    await expect(page).toHaveURL(/\/assistant\/[^/]+$/, { timeout: 60_000 });
    await expect(page).not.toHaveURL(/\/jobs\//);
    const article = page.locator('article.generated');
    // Parts 1–25 and 26–30, merged: one quiz numbered on to 30 with one answer key.
    await expect(article.locator('ol[start="26"]')).toHaveCount(1);
    await expect(article.locator('ol[start="30"]')).toHaveCount(1);
    await expect(article.locator('ol[start="31"]')).toHaveCount(0);
  });

  test(`a refused slide count keeps the slide request and names the range (${locale})`, async ({
    page,
  }) => {
    await signUp(page, locale);
    await openFromMenu(page, locale, t('nav.presentations'));
    await page.getByRole('link', { name: t('presentations.generate') }).click();
    const form = page.getByRole('form', { name: t('presentations.generate') });
    await form.getByLabel(t('assistant.topic'), { exact: true }).fill('Volcanoes');
    await form.getByLabel(t('assistant.subject')).selectOption('science');
    await openMore(form);
    await form.getByLabel(t('presentations.theme')).selectOption('forest');
    await form.getByLabel(t('presentations.slideCount')).fill('13');
    await form.getByRole('button', { name: t('presentations.draftSubmit') }).click();

    await expect(form.getByText(t('errors.outOfRangeBetween', { min: 3, max: 12 }))).toBeVisible();
    await expect(form.getByLabel(t('assistant.topic'), { exact: true })).toHaveValue('Volcanoes');
    await expect(form.getByLabel(t('assistant.subject'))).toHaveValue('science');
    await expect(form.getByLabel(t('presentations.theme'))).toHaveValue('forest');
    await expect(form.getByLabel(t('presentations.slideCount'))).toHaveValue('13');
  });
}

test('slides can be reordered, duplicated and removed before saving', async ({ page }) => {
  const t = createTranslator('en');
  await signUp(page, 'en');
  await openFromMenu(page, 'en', t('nav.presentations'));
  const create = page.getByRole('form', { name: t('presentations.newBlank') });
  await create.getByLabel(t('presentations.name')).fill('Plants');
  await create.getByRole('button', { name: t('presentations.create') }).click();

  const editor = page.getByRole('form', { name: t('presentations.edit') });
  await editor.getByRole('button', { name: t('presentations.addSlide') }).click();
  await editor.getByLabel(t('presentations.slideTitle'), { exact: true }).fill('Roots');
  await editor.getByRole('button', { name: t('presentations.duplicate') }).click();
  await editor.getByRole('button', { name: t('presentations.moveUp') }).click();
  await editor.getByRole('button', { name: t('presentations.removeSlide') }).click();
  await editor.getByRole('button', { name: t('presentations.save') }).click();
  await expect(
    page.getByRole('status').filter({ hasText: t('presentations.saved') }),
  ).toBeVisible();

  await page.getByRole('link', { name: t('presentations.back') }).click();
  await expect(page.getByText(t('presentations.slides', { count: 2 }))).toBeVisible();
});

test('a slide with a lot of text shrinks to fit inside its card', async ({ page }) => {
  const t = createTranslator('en');
  await signUp(page, 'en');
  await openFromMenu(page, 'en', t('nav.presentations'));
  const create = page.getByRole('form', { name: t('presentations.newBlank') });
  await create.getByLabel(t('presentations.name')).fill('Adjectives');
  await create.getByRole('button', { name: t('presentations.create') }).click();

  const editor = page.getByRole('form', { name: t('presentations.edit') });
  await editor.getByRole('button', { name: t('presentations.addSlide') }).click();
  await editor.getByLabel(t('presentations.layout')).selectOption('two_column');
  await editor
    .getByLabel(t('presentations.slideTitle'), { exact: true })
    .fill('Plain Sentence vs. Sentence with Adjectives');
  await editor
    .getByLabel(t('presentations.subtitle'))
    .fill('See how adjectives make writing better');
  await editor
    .getByLabel(t('presentations.content'))
    .fill('Compare the two sentences. Which one helps you see the picture?');
  await editor
    .getByLabel(t('presentations.bullets'))
    .fill(
      [
        'Plain: The cat sat on the mat.',
        'With adjectives: The fluffy, orange cat sat on the soft mat.',
        'Fluffy, orange, and soft are adjectives.',
        'Adjectives add details to help readers picture what is happening.',
      ].join('\n'),
    );

  const slide = page.locator('.slide').filter({ hasText: 'Plain Sentence vs.' });
  await expect(slide).toBeVisible();
  await expect
    .poll(() => slide.evaluate((e) => e.scrollHeight - e.clientHeight))
    .toBeLessThanOrEqual(1);
  // The title takes the slide theme's text color, not the page's heading color.
  const color = await slide.evaluate((e) => getComputedStyle(e).color);
  await expect(slide.locator('.slide-title')).toHaveCSS('color', color);
});

test('generations and presentations are visible only to their owner', async ({ page, browser }) => {
  await signUp(page, 'en');
  const generation = await writeWorksheet(page, 'en', 'Fractions');
  const presentation = await draftSlides(page, 'en', 'Volcanoes');

  const other = await browser.newPage();
  await signUp(other, 'en');
  for (const path of [generation, `${generation}/print`, presentation, `${presentation}/present`]) {
    expect((await other.goto(path))?.status()).toBe(404);
  }
  await other.close();
});
