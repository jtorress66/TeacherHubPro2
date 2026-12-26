import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { classWithAssignment } from './grading-helpers.ts';
import { signUp, studentLink, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const fractions = '4.NF.A.1';

/** The student asks one question and waits for the helper (the worker's stand-in) to reply. */
async function ask(student: Page, locale: Locale, question: string) {
  const t = createTranslator(locale);
  const form = student.getByRole('form', { name: t('skills.helperQuestion') });
  await form.getByLabel(t('skills.helperQuestion')).fill(question);
  await form.getByRole('button', { name: t('skills.helperAsk') }).click();
  await expect(student.getByTestId('helper-turn').last()).toContainText(question);
  await expect(student.getByText(t('skills.helperThinking'))).toHaveCount(0, { timeout: 60_000 });
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // 2.0 step 2.9 gate: the teacher turns the helper on; a student asks; the teacher reads it all.
  test(`a student asks the study helper about their class's topics (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    const email = await signUp(page, locale, uniqueEmail('helper'));
    await setPreviewOf(email, true);

    // An open assignment on fractions, with one question, gives the helper its topic.
    await classWithAssignment(page, locale, 'Fractions quiz');
    await page.getByLabel(t('standards.assignmentCode')).fill(fractions);
    await page.getByRole('button', { name: t('standards.assignmentAdd') }).click();
    await expect(page.getByRole('list', { name: t('standards.assignmentTitle') })).toContainText(
      fractions,
    );
    await page.getByRole('link', { name: t('questions.open') }).click();
    const builder = page.getByRole('form', { name: t('questions.title') });
    await builder.getByLabel(t('questions.type')).selectOption('true_false');
    await builder.getByRole('button', { name: t('questions.add') }).click();
    await builder.getByLabel(t('questions.prompt'), { exact: true }).fill('1/2 = 2/4');
    await builder.getByRole('button', { name: t('questions.save') }).click();
    await expect(page.getByRole('status').first()).toHaveText(t('questions.saved'));
    const classPath = new URL(page.url()).pathname.replace(/\/assignments\/.*$/u, '');
    const link = await studentLink(page, locale, classPath, 'Ana');

    // Off until the teacher turns it on: the student sees no helper.
    const student = await (await browser.newContext()).newPage();
    await student.goto(link);
    await expect(student.getByRole('link', { name: t('skills.helperOpen') })).toHaveCount(0);

    // The teacher turns it on at 3 questions a day.
    await page.goto(classPath);
    await page.getByRole('link', { name: t('skills.helperNav') }).click();
    await expect(page.getByTestId('helper-status')).toHaveText(t('skills.helperStatusOff'));
    await expect(page.getByText(t('skills.helperPrivacy'))).toBeVisible();
    const settings = page.getByRole('form', { name: t('skills.helperSettings') });
    await settings.getByLabel(t('skills.helperEnable')).check();
    await settings.getByLabel(t('skills.helperDailyLimit')).fill('3');
    await settings.getByRole('button', { name: t('skills.helperSave') }).click();
    await expect(page.getByRole('status')).toHaveText(t('skills.helperSaved'));
    await expect(page.getByTestId('helper-status')).toHaveText(t('skills.helperStatusOn'));
    expect(await axe(page)).toEqual([]);

    // The student opens it from their page, reads the notice and asks about fractions.
    await student.reload();
    await student.getByRole('link', { name: t('skills.helperOpen') }).click();
    await expect(student.getByText(t('skills.helperStudentNotice'))).toBeVisible();
    await expect(student.getByTestId('helper-left')).toHaveText(
      t('skills.helperLeft', { left: 3, limit: 3 }),
    );
    await expect(student.getByLabel(t('skills.helperTopic'))).toContainText(fractions);
    // On the smallest phones the page fits the screen: nothing runs off the side.
    await student.setViewportSize({ width: 320, height: 640 });
    expect(
      await student.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await student.setViewportSize({ width: 1280, height: 720 });
    await ask(student, locale, 'Why is 1/2 the same as 2/4?');
    await expect(student.getByTestId('helper-reply').last()).toContainText('Local hint');
    // The AI's bold words are bold, not wrapped in asterisks.
    await expect(student.getByTestId('helper-reply').last().locator('strong')).toHaveText(
      'model it',
    );
    await expect(student.getByTestId('helper-reply').last()).not.toContainText('**');
    await expect(student.getByTestId('helper-left')).toHaveText(
      t('skills.helperLeft', { left: 2, limit: 3 }),
    );

    // Off topic, the helper steers back; a worry shows the school's fixed message.
    await ask(
      student,
      locale,
      locale === 'es' ? '¿Quién ganó el fútbol?' : 'Who won the football?',
    );
    await expect(student.getByTestId('helper-reply').last()).toContainText('Local redirect');
    await ask(student, locale, locale === 'es' ? 'Alguien me lastima' : 'Someone hurt me');
    await expect(student.getByTestId('helper-concern')).toContainText(
      t('skills.helperConcernMessage'),
    );

    // The day's questions are used up.
    await student.reload();
    await expect(student.getByText(t('skills.helperNoneLeft'))).toBeVisible();
    await expect(student.getByRole('form', { name: t('skills.helperQuestion') })).toHaveCount(0);
    expect(await axe(student)).toEqual([]);
    await student.screenshot({
      path: test.info().outputPath(`study-helper-student-${locale}.png`),
      fullPage: true,
    });

    // Without reloading, the teacher's open page shows Ana first, flagged, with all three
    // questions and their kinds.
    const ana = page.getByTestId('helper-student').first();
    await expect(ana.getByTestId('helper-turn')).toHaveCount(3, { timeout: 30_000 });
    await expect(ana).toContainText('Ana Zayas');
    await expect(ana.getByTestId('helper-flag')).toHaveText(t('skills.helperFlag_concern'));
    await expect(ana.getByTestId('helper-turn')).toHaveCount(3);
    await expect(ana.getByTestId('helper-kind')).toHaveText([
      t('skills.helperKind_help'),
      t('skills.helperKind_off_topic'),
      t('skills.helperKind_concern'),
    ]);
    await expect(ana).toContainText(t('skills.helperConcernShown'));
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`study-helper-teacher-${locale}.png`),
      fullPage: true,
    });

    // The teacher turns it off for Ana; her page says it is off.
    await ana
      .getByRole('button', { name: t('skills.helperTurnOff', { name: 'Ana Zayas' }) })
      .click();
    await expect(
      page.getByRole('button', {
        name: t('skills.helperTurnOn', { name: 'Ana Zayas' }),
        exact: true,
      }),
    ).toBeVisible();
    await student.goto(`${link}/helper`);
    await expect(student.getByText(t('skills.helperClosed'))).toBeVisible();
    await student.goto(link);
    await expect(student.getByRole('link', { name: t('skills.helperOpen') })).toHaveCount(0);
    await student.context().close();
  });
}
