import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { fakeVoices, spokenBy } from './fake-voices.ts';
import { classWithStudents, signUp, uniqueEmail, openFold } from './helpers.ts';

type T = ReturnType<typeof createTranslator>;

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** The right answer is always Jupiter, whichever question comes first. */
const content = [
  'Largest planet? | Mars | *Jupiter | Venus',
  'Which planet has the Great Red Spot? | *Jupiter | Earth',
  'Which planet is a gas giant? | Mars | *Jupiter',
].join('\n');

async function createQuiz(page: Page, locale: Locale) {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/games`);
  await openFold(page, t('games.byHand'));
  const form = page.getByRole('form', { name: t('games.newGame') });
  await form.getByLabel(t('games.titleLabel')).fill('Planets live');
  await form.getByLabel(t('games.mode')).selectOption('quiz');
  await form.getByLabel(t('games.class')).selectOption({ label: 'Historia 6' });
  await form.getByRole('button', { name: t('games.builderAsText') }).click();
  await form.getByRole('textbox', { name: t('games.content'), exact: true }).fill(content);
  await form.getByRole('button', { name: t('games.create') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Planets live');
}

async function startLive(page: Page, t: T, locale: Locale) {
  await page.goto(`/${locale}/app/live`);
  const form = page.getByRole('form', { name: t('live.startTitle') });
  await form.getByLabel(t('live.kind_live')).check();
  await form.getByRole('button', { name: t('live.start') }).click();
  const pin = page.getByTestId('live-pin');
  await expect(pin).toHaveText(/^\d{6}$/);
  return (await pin.textContent()) ?? '';
}

async function joinIn(student: Page, t: T, locale: Locale, pin: string, name: string) {
  await student.goto(`/${locale}/play`);
  await student.getByLabel(t('play.pin')).fill(pin);
  await student.getByRole('button', { name: t('play.join') }).click();
  await student.getByRole('button', { name, exact: true }).click();
  await expect(student.getByText(t('play.waiting', { name }))).toBeVisible();
}

async function device(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await context.newPage();
  await fakeVoices(page);
  return page;
}

/** "31 s left", whatever the number and language. */
const secondsLeft = (t: T) =>
  new RegExp(t('live.timeLeft', { seconds: 0 }).replace('0', '\\d+'), 'u');

const fitsTheScreen = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const support = (name: string) => `skills.support_${name}` as Parameters<T>[0];

  // Learning-differences support, part 3C gate: a student's supports follow them into a live game
  // on their own device only (easy letters, read-aloud that lights up each answer, a calculator,
  // a longer timer for everyone and full speed points for extra time); the host's screen and a classmate's show no sign of them;
  // with 2.0 turned off nothing changes.
  test(`a student's supports work in a live game, on their own device only (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    const email = await signUp(page, locale, uniqueEmail('live-supports'));
    const classPath = await classWithStudents(page, locale);
    await createQuiz(page, locale);
    await page.goto(classPath);
    await page.getByRole('link', { name: 'Zayas', exact: true }).click();
    const form = page.getByRole('form', { name: t('skills.supportsTitle') });
    for (const name of ['easy_font', 'read_aloud', 'slower_speech', 'calculator', 'extra_time']) {
      await form.getByRole('checkbox', { name: t(support(name)), exact: true }).check();
    }
    await form.getByRole('button', { name: t('skills.supportsSave') }).click();
    await expect(
      page.getByRole('status').filter({ hasText: t('skills.supportsSaved') }),
    ).toBeVisible();

    const pin = await startLive(page, t, locale);
    const ana = await device(browser);
    await joinIn(ana, t, locale, pin, 'Ana');
    const ben = await device(browser);
    await joinIn(ben, t, locale, pin, 'Ben');

    // Ana's page starts in easy letters; Ben's as usual. Both may change how their page looks.
    await expect(ana.getByTestId('reading-tools')).toHaveClass(/rt-font-easy/);
    await expect(ben.getByTestId('reading-tools')).toHaveClass('reading-tools');
    await ana.getByText(t('skills.toolsOpen')).click();
    await ana.getByLabel(t('skills.support_larger_text')).check();
    await expect(ana.getByTestId('reading-tools')).toHaveClass(/rt-large/);
    await ana.getByText(t('skills.toolsOpen')).click();

    await page.getByRole('button', { name: t('live.startGame') }).click();
    await expect(ana.getByText(t('play.takeYourTime'))).toBeVisible();
    // Her own change is still there after the game sent a new view.
    await expect(ana.getByTestId('reading-tools')).toHaveClass(/rt-large/);
    await ana.getByRole('button', { name: t('learning.listen') }).click();
    const prompt = (await ana.locator('.live-question').textContent()) ?? '';
    await expect(ana.locator('.reading-now')).toHaveText(prompt);
    const options = await ana.locator('.answer-text').allTextContents();
    expect(await spokenBy(ana)).toEqual([prompt, ...options]);
    await ana.getByText(t('skills.support_calculator'), { exact: true }).click();
    await expect(ana.getByTestId('calculator')).toBeVisible();
    expect(await fitsTheScreen(ana)).toBe(true);
    expect(await axe(ana)).toEqual([]);
    await ana.screenshot({ path: test.info().outputPath(`ana-${locale}.png`), fullPage: true });

    // Everyone has the same longer timer: time to listen, then half as long again.
    for (const screen of [ana, ben, page]) {
      const left = (await screen.getByText(secondsLeft(t)).first().textContent()) ?? '';
      expect(Number(/\d+/u.exec(left)?.[0])).toBeGreaterThan(20);
    }

    // Ben and the teacher's screen show no sign of Ana's supports.
    await expect(ben.locator('.live-question')).toHaveText(prompt);
    for (const screen of [ben, page]) {
      await expect(screen.getByText(t('play.takeYourTime'))).toHaveCount(0);
      await expect(screen.getByRole('button', { name: t('learning.listen') })).toHaveCount(0);
      await expect(screen.getByText(t('skills.support_calculator'))).toHaveCount(0);
      await expect(screen.locator('.rt-font-easy')).toHaveCount(0);
    }
    expect(await fitsTheScreen(ben)).toBe(true);
    expect(await axe(ben)).toEqual([]);
    await ben.screenshot({ path: test.info().outputPath(`ben-${locale}.png`), fullPage: true });

    // Both answer right, well into the timer: Ana still earns every speed point, Ben does not.
    const jupiter = { name: /Jupiter$/u };
    await ben.getByRole('button', jupiter).click();
    await expect(ben.getByRole('status')).toHaveText(t('play.answered'));
    await ana.getByRole('button', jupiter).click();
    await expect(ana.getByRole('status')).toHaveText(t('play.correct', { points: 1000 }));
    await expect(ben.getByRole('status')).not.toHaveText(t('play.correct', { points: 1000 }));
    const board = page.getByRole('list', { name: t('live.leaderboard') });
    await expect(board.locator('.live-name')).toHaveText(['Ana', 'Ben']);
    await page.getByRole('button', { name: t('live.end') }).click();

    // The next student on the same tablet starts fresh, not with Ana's letters or size.
    const next = await startLive(page, t, locale);
    await joinIn(ana, t, locale, next, 'Cara');
    await expect(ana.getByTestId('reading-tools')).toHaveClass('reading-tools');

    // With 2.0 turned off for the school, a live game has no tools at all.
    await setPreviewOf(email, false);
    await joinIn(ben, t, locale, next, 'Ana');
    await expect(ben.getByTestId('reading-tools')).toHaveCount(0);
    for (const student of [ana, ben]) await student.context().close();
  });
}
