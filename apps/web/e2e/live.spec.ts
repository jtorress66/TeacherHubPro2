import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp, openFold } from './helpers.ts';

type T = ReturnType<typeof createTranslator>;

/** The fixed text of a message before its first number (scores vary with speed). */
const before = (message: string): string => message.split('\u0000')[0] ?? message;

const questions = [
  { prompt: 'Largest planet?', right: 'Jupiter', wrong: 'Mars' },
  { prompt: 'Closest to the Sun?', right: 'Mercury', wrong: 'Earth' },
  { prompt: 'The red planet?', right: 'Mars', wrong: 'Saturn' },
];
const content = [
  'Largest planet? | Mars | *Jupiter | Venus',
  'Closest to the Sun? | *Mercury | Earth',
  'The red planet? | Saturn | *Mars',
].join('\n');

/** A quiz (or a game of another mode) shared with the class "Historia 6". */
async function createQuiz(
  page: Page,
  locale: Locale,
  title: string,
  text = content,
  mode = 'quiz',
) {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/games`);
  await openFold(page, t('games.byHand'));
  const form = page.getByRole('form', { name: t('games.newGame') });
  await form.getByLabel(t('games.titleLabel')).fill(title);
  await form.getByLabel(t('games.mode')).selectOption(mode);
  await form.getByLabel(t('games.class')).selectOption({ label: 'Historia 6' });
  await form.getByRole('button', { name: t('games.builderAsText') }).click();
  await form.getByRole('textbox', { name: t('games.content'), exact: true }).fill(text);
  await form.getByRole('button', { name: t('games.create') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  return new URL(page.url()).pathname;
}

/** Starts a session from the Play to Learn page and returns its PIN. */
async function startSession(
  page: Page,
  t: T,
  locale: Locale,
  kind: 'live' | 'self_paced',
  teams?: number,
) {
  await page.goto(`/${locale}/app/live`);
  const form = page.getByRole('form', { name: t('live.startTitle') });
  await form.getByLabel(t(`live.kind_${kind}`)).check();
  if (teams !== undefined) await form.getByLabel(t('live.teams')).selectOption(String(teams));
  await form.getByRole('button', { name: t('live.start') }).click();
  const pin = page.getByTestId('live-pin');
  await expect(pin).toHaveText(/^\d{6}$/);
  return (await pin.textContent()) ?? '';
}

/** A student's own browser: enter the PIN, tap their name. */
async function joinAs(browser: Browser, locale: Locale, pin: string, name: string) {
  const t = createTranslator(locale);
  const context = await browser.newContext();
  const student = await context.newPage();
  await student.goto(`/${locale}/play`);
  await student.getByLabel(t('play.pin')).fill(pin);
  await student.getByRole('button', { name: t('play.join') }).click();
  await student.getByRole('button', { name, exact: true }).click();
  return student;
}

/** All four question types, one of each. */
const mixed = [
  'Largest planet? | Mars | *Jupiter',
  'Capital of Colombia? | =Bogotá',
  'Grito de Lares? | ~1868 | 1800..1900 | ±4',
  'Favourite planet? | ?Mars | ?Saturn',
].join('\n');

/** A sort-into-groups game: two groups of two animals. */
const animals = ['Mammals: Cat, Dog', 'Birds: Owl, Hen'].join('\n');
const groupOf = (animal: string) => (animal === 'Owl' || animal === 'Hen' ? 'Birds' : 'Mammals');

/** Types an answer in the box and sends it. */
async function typeAnswer(student: Page, t: T, text: string) {
  await student.getByLabel(t('play.typeAnswer')).fill(text);
  await student.getByRole('button', { name: t('play.send') }).click();
}

/** Moves the slider to a number and sends it. */
async function slideTo(student: Page, value: number) {
  await student.getByRole('slider').fill(String(value));
  await student.locator('.answer-input button[type="submit"]').click();
}

/** Answers each practice question right, in whatever order they come. */
async function answerPractice(student: Page, t: T, count: number) {
  for (let left = count; left > 0; left -= 1) {
    const prompt = (await student.locator('.game-question h2').textContent()) ?? '';
    if (prompt === 'Capital of Colombia?') await typeAnswer(student, t, 'Bogotá');
    else if (prompt === 'Grito de Lares?') await slideTo(student, 1868);
    else await student.getByRole('button', { name: 'Jupiter', exact: true }).click();
  }
}

/** Taps the answer with this option text on the question shown. */
async function answer(student: Page, option: string) {
  await student.getByRole('button', { name: new RegExp(`: ${option}$`, 'u') }).click();
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // Build step 12 gate: a host and 3 students play a live session; scores and insights are correct.
  test(`a host and three students play a live game; scores and insights are correct (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale);
    await classWithStudents(page, locale);
    const gamePath = await createQuiz(page, locale, 'Planets live');
    const pin = await startSession(page, t, locale, 'live');

    const ana = await joinAs(browser, locale, pin, 'Ana');
    const ben = await joinAs(browser, locale, pin, 'Ben');
    const cara = await joinAs(browser, locale, pin, 'Cara');
    await expect(ana.getByText(t('play.waiting', { name: 'Ana' }))).toBeVisible();
    await expect(page.getByRole('status')).toHaveText(t('live.players', { count: 3 }));
    expect(
      await new AxeBuilder({ page: ana }).withTags(['wcag2a', 'wcag2aa']).analyze(),
    ).toMatchObject({ violations: [] });

    await page.getByRole('button', { name: t('live.startGame') }).click();
    for (let index = 0; index < questions.length; index += 1) {
      const prompt = (await ana.locator('.live-question').textContent()) ?? '';
      const question = questions.find((q) => q.prompt === prompt) ?? questions[0];
      await answer(ana, question?.right ?? '');
      // Rounds are shuffled: Ben knows only the largest planet, whenever it comes.
      const benKnows = question?.prompt === 'Largest planet?';
      const [right, wrong] = [question?.right ?? '', question?.wrong ?? ''];
      await answer(ben, benKnows ? right : wrong);
      await answer(cara, question?.wrong ?? '');
      await expect(
        page.getByText(t('live.correctAnswer', { answer: question?.right ?? '' })),
      ).toBeVisible();
      await expect(ana.getByRole('status')).toContainText(
        before(t('play.correct', { points: '\u0000' })),
      );
      await expect(cara.getByRole('status')).toHaveText(t('play.wrong'));
      const last = index === questions.length - 1;
      await page.getByRole('button', { name: last ? t('live.finish') : t('live.next') }).click();
    }

    const board = page.getByRole('list', { name: t('live.leaderboard') });
    await expect(page.getByRole('heading', { name: t('live.finalResults') })).toBeVisible();
    await expect(board.locator('.live-name')).toHaveText(['Ana', 'Ben', 'Cara']);
    await expect(ana.getByText(t('play.ended'))).toBeVisible();
    await expect(ana.locator('.live-standing')).toContainText(
      before(t('play.rank', { rank: 1, points: '\u0000' })),
    );

    await page.goto(gamePath);
    await expect(
      page.getByText(t('live.insightsSummary', { sessions: 1, participants: 3, accuracy: 44 })),
    ).toBeVisible();
    const hardest = page.getByRole('table', { name: t('live.hardest') });
    await expect(hardest.getByRole('row').filter({ hasText: 'Largest planet?' })).toContainText(
      '67%',
    );
    await expect(hardest.getByRole('row').filter({ hasText: 'The red planet?' })).toContainText(
      '33%',
    );
    const students = page.getByRole('table', { name: t('live.student') });
    await expect(students.getByRole('row').filter({ hasText: 'Ana' })).toContainText('100%');
    await expect(students.getByRole('row').filter({ hasText: 'Ben' })).toContainText('33%');
    await expect(students.getByRole('row').filter({ hasText: 'Cara' })).toContainText('0%');
    for (const student of [ana, ben, cara]) await student.context().close();
  });

  test(`a team game: players are spread over two teams and teams score by average (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale);
    await classWithStudents(page, locale);
    await createQuiz(page, locale, 'Planets teams');
    const pin = await startSession(page, t, locale, 'live', 2);

    const ana = await joinAs(browser, locale, pin, 'Ana');
    const ben = await joinAs(browser, locale, pin, 'Ben');
    const cara = await joinAs(browser, locale, pin, 'Cara');
    const red = t('live.team_red');
    const blue = t('live.team_blue');
    await expect(ana.getByText(t('play.yourTeam', { team: red }))).toBeVisible();
    await expect(ben.getByText(t('play.yourTeam', { team: blue }))).toBeVisible();
    await expect(page.getByRole('list', { name: red }).getByRole('listitem')).toHaveText([
      /Ana/u,
      /Cara/u,
    ]);
    await expect(page.getByRole('list', { name: blue }).getByRole('listitem')).toHaveText([/Ben/u]);

    await page.getByRole('button', { name: t('live.startGame') }).click();
    for (let index = 0; index < questions.length; index += 1) {
      const prompt = (await ana.locator('.live-question').textContent()) ?? '';
      const question = questions.find((q) => q.prompt === prompt) ?? questions[0];
      // Ben alone on blue gets every answer; red has Ana right and Cara wrong.
      await answer(ana, question?.right ?? '');
      await answer(ben, question?.right ?? '');
      await answer(cara, question?.wrong ?? '');
      await expect(
        page.getByText(t('live.correctAnswer', { answer: question?.right ?? '' })),
      ).toBeVisible();
      const last = index === questions.length - 1;
      await page.getByRole('button', { name: last ? t('live.finish') : t('live.next') }).click();
    }

    // The team board also shows between questions, so wait for the end of the game itself.
    await expect(page.getByRole('heading', { name: t('live.finalResults') })).toBeVisible();
    const teams = page.getByRole('list', { name: t('live.teamBoard') });
    await expect(teams.getByRole('listitem')).toHaveCount(2);
    await expect(teams.getByRole('listitem').first()).toContainText(blue);
    await expect(ben.getByText(t('play.teamRank', { rank: 1 }))).toBeVisible();
    await expect(ana.getByText(t('play.teamRank', { rank: 2 }))).toBeVisible();
    expect(await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).toMatchObject({
      violations: [],
    });
    for (const student of [ana, ben, cara]) await student.context().close();
  });

  test(`typed, slider and poll questions in a live game, and what students typed after it (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale);
    await classWithStudents(page, locale);
    await createQuiz(page, locale, 'Planets mixed', mixed);
    const pin = await startSession(page, t, locale, 'live');
    const ana = await joinAs(browser, locale, pin, 'Ana');
    const ben = await joinAs(browser, locale, pin, 'Ben');
    await expect(page.getByRole('status')).toHaveText(t('live.players', { count: 2 }));
    await page.getByRole('button', { name: t('live.startGame') }).click();

    for (let index = 0; index < 4; index += 1) {
      const prompt = (await ana.locator('.live-question').textContent()) ?? '';
      const last = index === 3;
      if (prompt === 'Capital of Colombia?') {
        await typeAnswer(ana, t, 'bogota');
        await typeAnswer(ben, t, 'Lima');
        await expect(page.getByText(t('live.correctAnswer', { answer: 'Bogotá' }))).toBeVisible();
        await expect(page.getByText(t('live.percentRight', { percent: 50 }))).toBeVisible();
      } else if (prompt === 'Grito de Lares?') {
        await slideTo(ana, 1868);
        await slideTo(ben, 1890);
        await expect(page.getByText(t('live.correctAnswer', { answer: '1868' }))).toBeVisible();
        await expect(
          page.getByRole('list', { name: t('live.sliderAnswers') }).getByRole('listitem'),
        ).toHaveText(['1868', '1890']);
        await expect(ana.getByRole('status')).toContainText(
          before(t('play.correct', { points: '\u0000' })),
        );
      } else if (prompt === 'Favourite planet?') {
        await answer(ana, 'Mars');
        await answer(ben, 'Mars');
        await expect(page.getByText(t('live.votes'))).toBeVisible();
        await expect(ana.getByRole('status')).toHaveText(t('play.voted'));
      } else {
        await answer(ana, 'Jupiter');
        await answer(ben, 'Mars');
        await expect(page.getByText(t('live.correctAnswer', { answer: 'Jupiter' }))).toBeVisible();
      }
      await page.getByRole('button', { name: last ? t('live.finish') : t('live.next') }).click();
    }

    await expect(ana.locator('.live-standing').first()).toContainText(
      before(t('play.rank', { rank: 1, points: '\u0000' })),
    );
    await page.getByRole('link', { name: t('live.seeTyped') }).click();
    await expect(page.getByRole('heading', { name: t('live.typedTitle') })).toBeVisible();
    const typed = page.getByRole('table', { name: 'Capital of Colombia?' });
    await expect(typed.getByRole('row').filter({ hasText: 'bogota' })).toContainText(
      t('live.typedRight'),
    );
    await expect(typed.getByRole('row').filter({ hasText: 'Lima' })).toContainText(
      t('live.typedWrong'),
    );
    await expect(page.getByRole('main').getByText(/\b(?:Ana|Ben)\b/u)).toHaveCount(0);

    // After the game: Ben practises the three he missed on his phone; Ana got all right.
    await expect(
      ana.getByRole('button', { name: t('gamePlay.practiseMissed', { count: 3 }) }),
    ).toHaveCount(0);
    await ben.getByRole('button', { name: t('gamePlay.practiseMissed', { count: 3 }) }).click();
    await expect(ben.getByText(t('gamePlay.practiceNote'))).toBeVisible();
    await answerPractice(ben, t, 3);
    await expect(
      ben.getByText(t('gamePlay.result', { score: 3, total: 3, percent: 100 })),
    ).toBeVisible();
    await expect(ben.getByText(t('gamePlay.practiceAllRight'))).toBeVisible();
    await expect(ben.getByRole('button', { name: t('gamePlay.playAgain') })).toHaveCount(0);
    for (const student of [ana, ben]) await student.context().close();
  });

  test(`sort into groups live: players tap each item's group, then practise the group they missed (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    await signUp(page, locale);
    await classWithStudents(page, locale);
    await createQuiz(page, locale, 'Animals sort', animals, 'drag_drop');
    const pin = await startSession(page, t, locale, 'live');
    const ana = await joinAs(browser, locale, pin, 'Ana');
    const ben = await joinAs(browser, locale, pin, 'Ben');
    await expect(page.getByRole('status')).toHaveText(t('live.players', { count: 2 }));
    await page.getByRole('button', { name: t('live.startGame') }).click();

    // Ana sorts every animal right; Ben puts the owl with the mammals.
    for (let index = 0; index < 4; index += 1) {
      const animal = (await ana.locator('.live-question').textContent()) ?? '';
      await answer(ana, groupOf(animal));
      await answer(ben, animal === 'Owl' ? 'Mammals' : groupOf(animal));
      await expect(
        page.getByText(t('live.correctAnswer', { answer: groupOf(animal) })),
      ).toBeVisible();
      await page
        .getByRole('button', { name: index === 3 ? t('live.finish') : t('live.next') })
        .click();
    }

    // Ben practises the birds again, still choosing between both groups.
    await ben.getByRole('button', { name: t('gamePlay.practiseMissed', { count: 1 }) }).click();
    await expect(ben.getByText(t('gamePlay.practiceNote'))).toBeVisible();
    await expect(ben.getByLabel(t('gamePlay.groupFor', { item: 'Cat' }))).toHaveCount(0);
    for (const bird of ['Owl', 'Hen']) {
      const choice = ben.getByLabel(t('gamePlay.groupFor', { item: bird }));
      await expect(choice.getByRole('option')).toHaveCount(3);
      await choice.selectOption({ label: 'Birds' });
    }
    await ben.getByRole('button', { name: t('gamePlay.check') }).click();
    await expect(ben.getByText(t('gamePlay.practiceAllRight'))).toBeVisible();
    for (const student of [ana, ben]) await student.context().close();
  });
}

test('a self-paced round with typed, slider and poll questions is scored without the poll', async ({
  page,
  browser,
}) => {
  const t = createTranslator('en');
  await signUp(page, 'en');
  await classWithStudents(page, 'en');
  await createQuiz(page, 'en', 'Planets mixed practice', mixed);
  const pin = await startSession(page, t, 'en', 'self_paced');
  const ana = await joinAs(browser, 'en', pin, 'Ana');
  for (let left = 4; left > 0; left -= 1) {
    const prompt = (await ana.locator('.game-question h2').textContent()) ?? '';
    if (prompt === 'Capital of Colombia?') await typeAnswer(ana, t, 'Bogota');
    else if (prompt === 'Grito de Lares?') await slideTo(ana, 1870);
    else if (prompt === 'Favourite planet?') {
      await ana.getByRole('button', { name: 'Saturn', exact: true }).click();
    } else await ana.getByRole('button', { name: 'Jupiter', exact: true }).click();
  }
  await expect(
    ana.getByText(t('gamePlay.result', { score: 3, total: 3, percent: 100 })),
  ).toBeVisible();
  await ana.context().close();
});

test('a student practises only what they missed, again until all are right; practice does not count', async ({
  page,
  browser,
}) => {
  const t = createTranslator('en');
  await signUp(page, 'en');
  await classWithStudents(page, 'en');
  await createQuiz(page, 'en', 'Planets practice', mixed);
  const pin = await startSession(page, t, 'en', 'self_paced');
  const ana = await joinAs(browser, 'en', pin, 'Ana');
  // Everything right but the largest planet.
  for (let left = 4; left > 0; left -= 1) {
    const prompt = (await ana.locator('.game-question h2').textContent()) ?? '';
    if (prompt === 'Capital of Colombia?') await typeAnswer(ana, t, 'Bogota');
    else if (prompt === 'Grito de Lares?') await slideTo(ana, 1868);
    else if (prompt === 'Favourite planet?') {
      await ana.getByRole('button', { name: 'Saturn', exact: true }).click();
    } else await ana.getByRole('button', { name: 'Mars', exact: true }).click();
  }
  await expect(
    ana.getByText(t('gamePlay.result', { score: 2, total: 3, percent: 67 })),
  ).toBeVisible();

  // Practice has only that question; missed again, then right.
  await ana.getByRole('button', { name: t('gamePlay.practiseMissed', { count: 1 }) }).click();
  await expect(ana.getByText(t('gamePlay.practiceNote'))).toBeVisible();
  await expect(ana.locator('.game-question h2')).toHaveText('Largest planet?');
  await ana.getByRole('button', { name: 'Mars', exact: true }).click();
  await ana.getByRole('button', { name: t('gamePlay.practiseStillMissed', { count: 1 }) }).click();
  await ana.getByRole('button', { name: 'Jupiter', exact: true }).click();
  await expect(ana.getByText(t('gamePlay.practiceAllRight'))).toBeVisible();

  // The host's table still shows one play at 67%: practice never counts.
  await expect(page.getByRole('row').filter({ hasText: 'Ana' })).toContainText('67');
  await ana.context().close();
});

test('a self-paced session: a student plays on their own and the host sees their score', async ({
  page,
  browser,
}) => {
  const t = createTranslator('en');
  await signUp(page, 'en');
  await classWithStudents(page, 'en');
  await createQuiz(page, 'en', 'Planets practice');
  const pin = await startSession(page, t, 'en', 'self_paced');

  const ana = await joinAs(browser, 'en', pin, 'Ana');
  for (let left = questions.length; left > 0; left -= 1) {
    const prompt = (await ana.locator('.game-question h2').textContent()) ?? '';
    const question = questions.find((q) => q.prompt === prompt);
    await ana.getByRole('button', { name: question?.right ?? '', exact: true }).click();
  }
  await expect(
    ana.getByText(t('gamePlay.result', { score: 3, total: 3, percent: 100 })),
  ).toBeVisible();

  const progress = page.getByRole('table', { name: t('live.studentsPlaying') });
  await expect(progress.getByRole('row').filter({ hasText: 'Ana' })).toContainText('100%');
  await ana.context().close();
});

test('a wrong PIN says no game is open, and a taken name cannot be picked twice', async ({
  page,
  browser,
}) => {
  const t = createTranslator('en');
  await page.goto('/en/play');
  await page.getByLabel(t('play.pin')).fill('000000');
  await page.getByRole('button', { name: t('play.join') }).click();
  await expect(page.getByText(t('play.notFound'))).toBeVisible();

  const host = await browser.newPage();
  await signUp(host, 'en');
  await classWithStudents(host, 'en');
  await createQuiz(host, 'en', 'Planets once');
  const pin = await startSession(host, t, 'en', 'live');
  const ana = await joinAs(browser, 'en', pin, 'Ana');
  await expect(ana.getByText(t('play.waiting', { name: 'Ana' }))).toBeVisible();
  await page.getByLabel(t('play.pin')).fill(pin);
  await page.getByRole('button', { name: t('play.join') }).click();
  await expect(page.getByRole('button', { name: /^Ana/u })).toBeDisabled();
  await expect(page.getByRole('button', { name: /^Ana/u })).toContainText(t('play.taken'));
});
