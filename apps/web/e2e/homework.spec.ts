import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { classWithStudents, signUp, studentLink, openFold } from './helpers.ts';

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

/** Answers the quiz, getting "Largest planet?" wrong and the rest right. */
async function playMissingOne(student: Page) {
  const total = questions.length;
  for (let i = 0; i < total; i += 1) {
    const prompt = (await student.locator('.game-question h2').textContent()) ?? '';
    const question = questions.find((q) => q.prompt === prompt);
    const answer = question?.prompt === 'Largest planet?' ? question.wrong : question?.right;
    await student.getByRole('button', { name: answer ?? prompt, exact: true }).click();
  }
}

/** A date some days from now, as a date box takes it. */
const daysAhead = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** The family's portal link for Ana, emailed to the development mailbox. */
async function familyLink(page: Page, locale: Locale, classPath: string): Promise<string> {
  const t = createTranslator(locale);
  await page.goto(`${classPath}/portal-links`);
  const email = page.getByRole('form', { name: `${t('portalLinks.email')}: Ana Zayas` });
  await email.getByLabel(t('portalLinks.emailTo')).fill('parent@example.com');
  await email.getByRole('button', { name: t('portalLinks.send') }).click();
  await expect(email.getByRole('status')).toBeVisible();
  await page.goto(`/${locale}/dev/mail`);
  const mail = page.getByRole('article').filter({ hasText: 'To parent@example.com' }).first();
  const body = (await mail.locator('pre').textContent()) ?? '';
  return /https?:\/\/\S+\/p\/\S+/u.exec(body)?.[0] ?? '';
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  /** A label's words before its date, to find it whatever the date reads. */
  const before = (key: 'homework.label_due' | 'homework.dueOn') =>
    t(key, { date: '' }).trim().replace(/[:·]$/u, '').trim();

  test(`a teacher sets a game as homework; the student plays it and the family sees it done (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    await signUp(page, locale);
    const classPath = await classWithStudents(page, locale);
    const url = await studentLink(page, locale, classPath, 'Ana Zayas');
    const portal = await familyLink(page, locale, classPath);

    // A quiz for the class, then homework from its page.
    await page.goto(`/${locale}/app/games`);
    await openFold(page, t('games.byHand'));
    const form = page.getByRole('form', { name: t('games.newGame') });
    await form.getByLabel(t('games.titleLabel')).fill('Planets homework');
    await form.getByLabel(t('games.mode')).selectOption('quiz');
    await form.getByLabel(t('games.class')).selectOption({ label: 'Historia 6' });
    await form.getByRole('button', { name: t('games.builderAsText') }).click();
    await form.getByRole('textbox', { name: t('games.content'), exact: true }).fill(content);
    await form.getByRole('button', { name: t('games.create') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Planets homework');
    const gamePath = new URL(page.url()).pathname;

    const section = page.getByRole('region', { name: t('homework.title'), exact: true });
    await expect(section.getByText(t('homework.none'))).toBeVisible();
    // A date in the past is refused.
    await section.getByLabel(t('homework.dueDate')).fill('2020-01-01');
    await section.getByRole('button', { name: t('homework.assign') }).click();
    await expect(section.getByRole('alert')).toHaveText(t('homework.problem_dueRange'));

    await section.getByLabel(t('homework.dueDate')).fill(daysAhead(7));
    await section.getByLabel(t('homework.dueTime')).fill('17:00');
    await section.getByRole('button', { name: t('homework.assign') }).click();
    await expect(section.getByRole('status')).toHaveText(t('homework.assigned'));
    const listed = section.getByRole('list', { name: t('homework.list') });
    await expect(listed).toContainText(t('homework.state_open'));
    await expect(listed).toContainText(t('homework.counts', { done: 0, late: 0, notStarted: 3 }));

    // The student sees it with its due date, plays it calmly (no timer), and it shows done.
    const student = await browser.newPage();
    await student.goto(url);
    const homework = student.getByRole('list', { name: t('homework.yourHomework') });
    await expect(homework).toContainText('Planets homework');
    await expect(homework).toContainText(before('homework.label_due'));
    await homework.getByRole('link', { name: 'Planets homework' }).click();
    await expect(student.getByRole('timer')).toHaveCount(0);
    await playMissingOne(student);
    await expect(
      student.getByText(t('gamePlay.result', { score: 2, total: 3, percent: 67 })),
    ).toBeVisible();
    await student.goto(url);
    await expect(student.getByRole('list', { name: t('homework.yourHomework') })).toContainText(
      t('homework.label_done'),
    );

    // The family sees the due date and that it is done, never a score there.
    const parent = await (await browser.newContext()).newPage();
    await parent.goto(portal);
    const family = parent.getByRole('list', { name: t('homework.familyTitle') });
    await expect(family).toContainText('Planets homework');
    await expect(family).toContainText(t('homework.family_done'));
    await expect(family).not.toContainText('67');

    // The teacher's progress page: who is done, who has not started, the most missed question.
    await page.goto(gamePath);
    await expect(section.getByRole('list', { name: t('homework.list') })).toContainText(
      t('homework.counts', { done: 1, late: 0, notStarted: 2 }),
    );
    await section.getByRole('link', { name: t('homework.seeProgress') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t('homework.progressTitle', { title: 'Planets homework' }),
    );
    const students = page.getByRole('table', { name: t('homework.students') });
    const ana = students.getByRole('row').filter({ hasText: 'Ana Zayas' });
    await expect(ana).toContainText(t('homework.status_done'));
    await expect(ana).toContainText('67%');
    await expect(students.getByRole('row').filter({ hasText: 'Ben Acosta' })).toContainText(
      t('homework.status_not_started'),
    );
    const missed = page.getByRole('list', { name: t('homework.mostMissed') });
    await expect(missed).toContainText('Largest planet?');
    await expect(missed).toContainText(t('homework.missedBy', { count: 1 }));
    await expect(missed).not.toContainText('Ana');

    // Closing takes it off the student's page; reopening brings it back.
    await page.getByRole('button', { name: t('homework.close') }).click();
    await expect(page.getByText(t('homework.state_closed'), { exact: true })).toBeVisible();
    await student.goto(url);
    await expect(student.getByRole('list', { name: t('homework.yourHomework') })).toHaveCount(0);
    await page.getByRole('button', { name: t('homework.reopen') }).click();
    await expect(page.getByText(t('homework.state_open'), { exact: true })).toBeVisible();
    await student.goto(url);
    await expect(student.getByRole('list', { name: t('homework.yourHomework') })).toBeVisible();

    // Deleting the homework keeps the game and its plays.
    await page.getByRole('button', { name: t('homework.delete') }).click();
    await expect(section.getByText(t('homework.none'))).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Planets homework');
    await student.goto(url);
    await expect(student.getByRole('list', { name: t('homework.yourHomework') })).toHaveCount(0);
    await student.close();
    await parent.close();
  });
}
