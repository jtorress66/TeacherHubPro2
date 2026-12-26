import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp, uniqueEmail, openFold } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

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
  await form.getByLabel(t('games.titleLabel')).fill('Planets');
  await form.getByLabel(t('games.mode')).selectOption('quiz');
  await form.getByLabel(t('games.class')).selectOption({ label: 'Historia 6' });
  await form.getByRole('button', { name: t('games.builderAsText') }).click();
  await form.getByRole('textbox', { name: t('games.content'), exact: true }).fill(content);
  await form.getByRole('button', { name: t('games.create') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Planets');
}

/** Ana's personal link. */
async function anasLink(page: Page, locale: Locale, classPath: string): Promise<string> {
  const t = createTranslator(locale);
  await page.goto(`${classPath}/student-links`);
  await page.getByRole('button', { name: t('studentLinks.issue') }).click();
  const issued = page.getByRole('region', { name: t('studentLinks.issuedTitle') });
  const row = issued.getByRole('row').filter({ hasText: 'Ana Zayas' });
  return (await row.getByTestId('student-link').getAttribute('href')) ?? '';
}

async function phone(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
  return context.newPage();
}

const fitsTheScreen = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // Joining a live game must be hard to get wrong: a student on their own page is told the class
  // is live and joins with one tap, as themselves; anyone else scans a QR code or types a short
  // address. The practice page says it is practice.
  test(`students join what the class is doing live from their own page or a QR code (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    await signUp(page, locale, uniqueEmail('live-joining'));
    const classPath = await classWithStudents(page, locale);
    await createQuiz(page, locale);
    const link = await anasLink(page, locale, classPath);

    // Ana is practising on her own, and the page says so. Nothing is live yet.
    const ana = await phone(browser);
    await ana.goto(link);
    await ana.getByRole('link', { name: 'Planets' }).click();
    await expect(ana.getByText(t('play.onYourOwn'))).toBeVisible();
    await expect(ana.getByText(t('play.classLive'))).toHaveCount(0);

    // The teacher starts. The big screen has a QR code and an address short enough to type.
    await page.goto(`/${locale}/app/live`);
    const form = page.getByRole('form', { name: t('live.startTitle') });
    await form.getByLabel(t('live.kind_live')).check();
    await form.getByRole('button', { name: t('live.start') }).click();
    await expect(page.getByTestId('live-pin')).toHaveText(/^\d{6}$/);
    const pin = (await page.getByTestId('live-pin').textContent()) ?? '';
    const code = page.getByRole('img', { name: t('live.qrAlt') });
    await expect(code).toBeVisible();
    await expect(page.locator('.live-join-at')).toHaveText(/[^/]\/play$/u);
    expect(await axe(page)).toEqual([]);
    await page.screenshot({ path: test.info().outputPath(`lobby-${locale}-${pin}.png`) });

    // Ana's practice page notices by itself. One tap: no PIN, no name to pick.
    await expect(ana.getByText(t('play.classLive'))).toBeVisible({ timeout: 20_000 });
    expect(await fitsTheScreen(ana)).toBe(true);
    expect(await axe(ana)).toEqual([]);
    await ana.screenshot({ path: test.info().outputPath(`banner-${locale}.png`) });
    await ana.getByRole('link', { name: t('play.joinNow'), exact: true }).click();
    await expect(ana.getByText(t('play.waiting', { name: 'Ana' }))).toBeVisible();
    await expect(ana.getByTestId('reading-tools')).toHaveCount(1);

    // Ben scans the code: the PIN is filled in, so he only taps his name.
    const ben = await phone(browser);
    await ben.goto(`/${locale}/play?pin=${pin}`);
    await ben.getByRole('button', { name: 'Ben', exact: true }).click();
    await expect(ben.getByText(t('play.waiting', { name: 'Ben' }))).toBeVisible();

    // Every screen shows the same question. After a reload, Ana is still Ana.
    await page.getByRole('button', { name: t('live.startGame') }).click();
    const prompt = (await page.locator('.live-question').textContent()) ?? '';
    await expect(ana.locator('.live-question')).toHaveText(prompt);
    await expect(ben.locator('.live-question')).toHaveText(prompt);
    await ana.reload();
    await expect(ana.locator('.live-question')).toHaveText(prompt);
    await ana.getByRole('button', { name: /Jupiter$/u }).click();
    await expect(ana.getByText(t('play.answered'))).toBeVisible();

    // Once it ends, the banner goes and the join page says there is nothing live.
    await page.getByRole('button', { name: t('live.end') }).click();
    await expect(ana.getByText(t('play.ended'))).toBeVisible();
    await ana.getByRole('link', { name: t('student.backHome') }).click();
    await expect(ana.getByRole('heading', { level: 1 })).toContainText('Ana');
    await expect(ana.getByText(t('play.classLive'))).toHaveCount(0);
    await ana.goto(`${link}/live`);
    await expect(ana.getByText(t('play.noneLive'))).toBeVisible();

    // A live lesson works the same way.
    await page.goto(`/${locale}/app/presentations`);
    await page.getByRole('link', { name: t('presentations.generate') }).click();
    const draft = page.getByRole('form', { name: t('presentations.generate') });
    await draft.getByLabel(t('assistant.topic'), { exact: true }).fill('Volcanes');
    await draft.getByRole('button', { name: t('presentations.draftSubmit') }).click();
    await page.getByRole('button', { name: t('presentations.keep') }).click({ timeout: 30_000 });
    const present = page.getByRole('form', { name: t('lessons.presentLive') });
    await present.getByLabel(t('live.class')).selectOption({ label: 'Historia 6' });
    await present.getByRole('button', { name: t('lessons.presentLive') }).click();
    await expect(page.getByRole('img', { name: t('live.qrAlt') })).toBeVisible();
    await ana.goto(link);
    await ana.getByRole('link', { name: t('play.joinNow'), exact: true }).click();
    await expect(ana.getByText(t('lessons.waiting'))).toBeVisible();
    await expect(page.getByText(t('lessons.joined', { count: 1 }))).toBeVisible();
    for (const student of [ana, ben]) await student.context().close();
  });
}
