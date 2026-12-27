import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { classWithStudents, makeBold, signUp, uniqueEmail, openFold } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const content = [
  'Largest planet? | Mars | *Jupiter | Venus',
  'Closest to the Sun? | *Mercury | Earth',
  'The red planet? | Saturn | *Mars',
].join('\n');

/** What the local stand-in adds to each adapted line. */
const tip = '(read it twice)';

/** A date some days from now, as a date box takes it. */
const daysAhead = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

/** Issues every student's link once, and returns Ana's and Ben's. */
async function links(page: Page, locale: Locale, classPath: string) {
  const t = createTranslator(locale);
  await page.goto(`${classPath}/student-links`);
  await page.getByRole('button', { name: t('studentLinks.issue') }).click();
  const issued = page.getByRole('region', { name: t('studentLinks.issuedTitle') });
  const linkOf = async (name: string) =>
    (await issued
      .getByRole('row')
      .filter({ hasText: name })
      .getByTestId('student-link')
      .getAttribute('href')) ?? '';
  return { ana: await linkOf('Ana Zayas'), ben: await linkOf('Ben Acosta') };
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // Learning-differences support, part 3B gate: the teacher asks for a version of a game written
  // for areas of need; checks it beside the original; approves it for the students the app
  // suggests from their supports. Only they play it (with no label); the homework progress page
  // marks them; the approval is logged; deleting it gives them the original again.
  test(`a teacher adapts a game for chosen students (${locale})`, async ({ page, browser }) => {
    test.setTimeout(300_000);
    const title = `Planets game ${locale}`;
    const email = await signUp(page, locale, uniqueEmail('game-versions'));
    const classPath = await classWithStudents(page, locale);

    // A quiz for the class, set as homework.
    await page.goto(`/${locale}/app/games`);
    await openFold(page, t('games.byHand'));
    const form = page.getByRole('form', { name: t('games.newGame') });
    await form.getByLabel(t('games.titleLabel')).fill(title);
    await form.getByLabel(t('games.mode')).selectOption('quiz');
    await form.getByLabel(t('games.class')).selectOption({ label: 'Historia 6' });
    await form.getByRole('button', { name: t('games.builderAsText') }).click();
    await form.getByRole('textbox', { name: t('games.content'), exact: true }).fill(content);
    await form.getByRole('button', { name: t('games.create') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    const gamePath = new URL(page.url()).pathname;
    const homework = page.getByRole('region', { name: t('homework.title'), exact: true });
    await homework.getByLabel(t('homework.dueDate')).fill(daysAhead(7));
    await homework.getByLabel(t('homework.dueTime')).fill('17:00');
    await homework.getByRole('button', { name: t('homework.assign') }).click();
    await expect(homework.getByRole('status')).toHaveText(t('homework.assigned'));

    // With 2.0 turned off for the school: no versions section.
    await setPreviewOf(email, false);
    await page.reload();
    await expect(page.getByRole('heading', { name: t('skills.versionsTitle') })).toHaveCount(0);
    await setPreviewOf(email, true);

    // Ana needs reading support.
    await page.goto(classPath);
    await page.getByRole('link', { name: 'Zayas', exact: true }).click();
    const supports = page.getByRole('form', { name: t('skills.supportsTitle') });
    await supports.getByRole('checkbox', { name: t('skills.support_easy_font') }).check();
    await supports.getByRole('button', { name: t('skills.supportsSave') }).click();
    await expect(
      page.getByRole('status').filter({ hasText: t('skills.supportsSaved') }),
    ).toBeVisible();

    // The game page explains versions; an area must be chosen.
    await page.goto(gamePath);
    const section = page.getByRole('region', { name: t('skills.versionsTitle') });
    await expect(section.getByText(t('skills.gameVersionsIntro'))).toBeVisible();
    await expect(section.getByText(t('skills.versionsNone'))).toBeVisible();
    const request = section.getByRole('form', { name: t('skills.versionsCreate') });
    await request.getByRole('button', { name: t('skills.versionsCreate') }).click();
    await expect(request.getByText(t('skills.versionsPickArea'))).toBeVisible();
    await request.getByRole('checkbox', { name: t('skills.supportArea_reading') }).check();
    expect(await axe(page)).toEqual([]);
    await request.getByRole('button', { name: t('skills.versionsCreate') }).click();

    // The draft beside the original, editable, choices in place; Ana is suggested, Ben is not.
    await expect(page.getByText(t('skills.gameVersionsDraftNote'))).toBeVisible({
      timeout: 30_000,
    });
    const review = page.getByRole('form', { name: t('skills.versionsReview') });
    const first = review.getByRole('group', { name: t('skills.gameVersionsItem', { number: 1 }) });
    await expect(first.locator('.version-original').getByText('Largest planet?')).toBeVisible();
    const text = first.getByRole('textbox', {
      name: t('skills.gameVersionsItem', { number: 1 }),
      exact: true,
    });
    // Key words show in bold, never their marks.
    await expect(text).toHaveText(`Largest planet? ${tip}`);
    await expect(text.locator('strong')).toHaveText('twice');
    await expect(review).not.toContainText('**');
    await expect(
      first.getByRole('textbox', {
        name: t('skills.gameVersionsChoice', { number: 1, letter: 'B' }),
      }),
    ).toHaveText('Jupiter');
    const who = review.getByRole('group', { name: t('skills.versionsWho') });
    await expect(who.getByRole('checkbox', { name: /Zayas, Ana/u })).toBeChecked();
    await expect(who.getByRole('checkbox', { name: /Acosta, Ben/u })).not.toBeChecked();
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`adapted-game-review-${locale}.png`),
      fullPage: true,
    });
    await text.fill('Which planet is the largest? Take your time.');
    await makeBold(first, text, 'planet', t('skills.versionsBold'));
    await review.getByRole('button', { name: t('skills.versionsApprove') }).click();

    // The version is listed, in use, for Ana.
    await expect(
      page.getByRole('status').filter({ hasText: t('skills.versionsSaved') }),
    ).toBeVisible();
    const listed = page.getByRole('region', { name: t('skills.versionsTitle') });
    await expect(listed.getByText(t('skills.versionsInUse'))).toBeVisible();
    await expect(
      listed.getByText(t('skills.versionsStudents', { names: 'Ana Zayas' })),
    ).toBeVisible();
    expect(await axe(page)).toEqual([]);

    // Ana plays her version as homework, with no label, and her right answers still count;
    // Ben plays the original.
    const { ana: anaLink, ben: benLink } = await links(page, locale, classPath);
    const ana = await (await browser.newContext()).newPage();
    await ana.goto(anaLink);
    await ana
      .getByRole('list', { name: t('homework.yourHomework') })
      .getByRole('link', { name: title })
      .click();
    const questions = ana.locator('.game-question h2');
    await expect(ana.getByText(t('skills.versionsMarker'))).toHaveCount(0);
    for (let i = 0; i < 3; i += 1) {
      const shown = (await questions.textContent()) ?? '';
      expect(shown).not.toBe('Largest planet?');
      const right = shown.includes('largest')
        ? 'Jupiter'
        : shown.includes('Sun')
          ? 'Mercury'
          : 'Mars';
      if (right !== 'Jupiter') {
        // The version's key word is bold on Ana's screen, not wrapped in asterisks.
        expect(shown).toMatch(/ \(read it twice\)$/u);
        await expect(questions.locator('strong')).toHaveText('twice');
      }
      await ana.getByRole('button', { name: right, exact: true }).click();
    }
    await expect(
      ana.getByText(t('gamePlay.result', { score: 3, total: 3, percent: 100 })),
    ).toBeVisible();
    await ana.context().close();
    const ben = await (await browser.newContext()).newPage();
    await ben.goto(benLink);
    await ben
      .getByRole('list', { name: t('homework.yourHomework') })
      .getByRole('link', { name: title })
      .click();
    await expect(ben.locator('.game-question h2')).toHaveText(
      /^(Largest planet|Closest to the Sun|The red planet)\?$/u,
    );
    await ben.context().close();

    // The homework progress page marks Ana as playing an adapted version.
    await page.goto(gamePath);
    await page
      .getByRole('region', { name: t('homework.title'), exact: true })
      .getByRole('link', { name: t('homework.seeProgress') })
      .click();
    const students = page.getByRole('table', { name: t('homework.students') });
    await expect(
      students
        .getByRole('row')
        .filter({ hasText: 'Ana Zayas' })
        .getByText(t('skills.versionsMarker')),
    ).toBeVisible();
    await expect(
      students
        .getByRole('row')
        .filter({ hasText: 'Ben Acosta' })
        .getByText(t('skills.versionsMarker')),
    ).toHaveCount(0);
    expect(await axe(page)).toEqual([]);

    // The approval is in the Approvals log.
    await page.goto(`/${locale}/app/approvals`);
    await expect(
      page.getByRole('cell', {
        name: new RegExp(t('activity.action_ai_game_version_approved'), 'u'),
      }),
    ).toBeVisible();

    // Deleting the version gives Ana the original again.
    await page.goto(gamePath);
    await page
      .getByRole('region', { name: t('skills.versionsTitle') })
      .getByRole('button', { name: t('skills.versionsDelete') })
      .click();
    await expect(
      page.getByRole('status').filter({ hasText: t('skills.versionsDeleted') }),
    ).toBeVisible();
    await expect(page.getByText(t('skills.versionsNone'))).toBeVisible();
  });
}
