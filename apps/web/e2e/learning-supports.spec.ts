import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { classWithAssignment, importQuestions } from './grading-helpers.ts';
import { signUp, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const spokenWords = 'Because the Earth turns';

/**
 * Stands in for the browser's voices: read-aloud lights up the first piece it is asked to say and
 * keeps what it said in `window.spoken`; speech-to-text "hears" a fixed sentence.
 */
async function fakeVoices(page: Page): Promise<void> {
  await page.addInitScript((heard) => {
    const spoken: string[] = [];
    const define = (name: string, value: unknown) => {
      Object.defineProperty(window, name, { value, configurable: true });
    };
    define('spoken', spoken);
    define(
      'SpeechSynthesisUtterance',
      class {
        lang = '';
        rate = 1;
        onstart: (() => void) | null = null;
        onend: (() => void) | null = null;
        constructor(readonly text: string) {}
      },
    );
    define('speechSynthesis', {
      speak: (utterance: { text: string; onstart: (() => void) | null }) => {
        spoken.push(utterance.text);
        if (spoken.length === 1) utterance.onstart?.();
      },
      cancel: () => undefined,
    });
    define(
      'SpeechRecognition',
      class {
        lang = '';
        interimResults = false;
        continuous = false;
        onresult: ((event: unknown) => void) | null = null;
        onerror: (() => void) | null = null;
        onend: (() => void) | null = null;
        start() {
          setTimeout(() => {
            this.onresult?.({ results: [[{ transcript: heard }]] });
            this.onend?.();
          }, 10);
        }
        stop() {
          this.onend?.();
        }
      },
    );
  }, spokenWords);
}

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

async function studentPage(browser: Browser, url: string): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await fakeVoices(page);
  await page.goto(url);
  return page;
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const support = (name: string) => `skills.support_${name}` as Parameters<typeof t>[0];

  // Learning-differences support, part 1 gate: the teacher ticks needs (never a label) by area;
  // the roster marks the student; the student's pages start with those tools (easy letters, a
  // calculator, one question at a time, spoken answers once the school allows them, read-aloud
  // that lights up what it reads); the student's own display choices stay on their device; a
  // classmate without supports gets none of the work tools.
  test(`a student's supports become tools on their own pages (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(300_000);
    const title = `Planets ${locale}`;
    const email = await signUp(page, locale, uniqueEmail('supports'));
    await setPreviewOf(email, true);
    const classPath = await classWithAssignment(page, locale, title);
    await importQuestions(page, locale);

    // The teacher ticks Ana's needs, grouped by area, each saying what it does.
    await page.goto(classPath);
    await page.getByRole('link', { name: 'Zayas', exact: true }).click();
    const form = page.getByRole('form', { name: t('skills.supportsTitle') });
    await expect(form.getByRole('group', { name: t('skills.supportArea_math') })).toBeVisible();
    await expect(form.getByText(t('skills.supportsNeedsHint'))).toBeVisible();
    for (const name of [
      'easy_font',
      'calculator',
      'one_at_a_time',
      'spoken_answers',
      'spelling_not_counted',
    ]) {
      await form.getByRole('checkbox', { name: t(support(name)) }).check();
    }
    await form.getByRole('button', { name: t('skills.supportsSave') }).click();
    await expect(
      page.getByRole('status').filter({ hasText: t('skills.supportsSaved') }),
    ).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`supports-form-${locale}.png`),
      fullPage: true,
    });

    // The roster marks Ana, and only Ana.
    await page.goto(classPath);
    await expect(page.getByTestId('roster-supports')).toHaveCount(1);
    await expect(page.getByTestId('roster-supports')).toHaveText(
      t('skills.rosterSupports', { count: 5 }),
    );

    // Spoken answers stay off until whoever runs the school turns them on.
    const { ana, ben } = await links(page, locale, classPath);
    const before = await studentPage(browser, ana);
    await before.getByRole('link', { name: title }).click();
    await expect(before.getByTestId('question-progress')).toBeVisible();
    await expect(before.locator('.speak-answer')).toHaveCount(0);
    await before.context().close();
    await page.goto(`/${locale}/app/school`);
    const switches = page.getByRole('form', { name: t('skills.schoolSupportsTitle') });
    await expect(switches.getByText(t('skills.spokenHint'))).toBeVisible();
    await switches.getByLabel(t('skills.spokenSwitch')).check();
    await switches.getByRole('button', { name: t('schoolOverview.save') }).click();
    await expect(switches.getByRole('status')).toHaveText(t('schoolOverview.saved'));

    // Ana's pages start in easy-to-read letters; her own changes stay on her device.
    const student = await studentPage(browser, ana);
    const tools = student.getByTestId('reading-tools');
    await expect(tools).toHaveClass(/rt-font-easy/);
    await student.getByText(t('skills.toolsOpen')).click();
    await student.getByLabel(t('skills.support_larger_text')).check();
    await expect(tools).toHaveClass(/rt-large/);
    await student.reload();
    await expect(student.getByTestId('reading-tools')).toHaveClass(/rt-large/);
    await student.getByText(t('skills.toolsOpen')).click();
    await student.getByRole('button', { name: t('skills.toolsReset') }).click();
    await expect(student.getByTestId('reading-tools')).not.toHaveClass(/rt-large/);
    await expect(student.getByTestId('reading-tools')).toHaveClass(/rt-font-easy/);

    // The calculator.
    await student.getByRole('link', { name: title }).click();
    await student.getByText(t('skills.support_calculator'), { exact: true }).click();
    const calculator = student.getByTestId('calculator');
    for (const key of ['1', '2']) {
      await calculator.getByRole('button', { name: key, exact: true }).click();
    }
    await calculator.getByRole('button', { name: t('skills.calc_times') }).click();
    await calculator.getByRole('button', { name: '3', exact: true }).click();
    await calculator.getByRole('button', { name: t('skills.calc_equals') }).click();
    await expect(calculator.getByLabel(t('skills.calcDisplay'))).toHaveText('36');

    // One question at a time; read-aloud lights up the part it is reading.
    await expect(student.getByTestId('question-progress')).toHaveText(
      t('skills.oneQuestionOf', { number: 1, total: 3 }),
    );
    await expect(student.getByRole('button', { name: t('student.submit') })).toHaveCount(0);
    await student
      .getByRole('button', {
        name: `${t('learning.listen')} ${t('student.listenQuestion', { number: 1 })}`,
      })
      .click();
    await expect(student.locator('.reading-now')).toHaveText('A. Choose the best answer.');
    const spoken = await student.evaluate(() => (window as unknown as { spoken: string[] }).spoken);
    expect(spoken).toEqual([
      'A. Choose the best answer.',
      'Which planet is closest to the Sun?',
      'Mercury',
      'Venus',
      'Mars',
    ]);
    await student.getByRole('radio', { name: 'Mercury' }).check();
    await expect(student.getByText('The Sun is a star.')).toBeHidden();
    await student.getByRole('button', { name: t('skills.nextQuestion') }).click();
    await student.getByRole('radio', { name: t('questions.true') }).check();
    await student.getByRole('button', { name: t('skills.nextQuestion') }).click();
    await expect(student.getByTestId('question-progress')).toHaveText(
      t('skills.oneQuestionOf', { number: 3, total: 3 }),
    );

    // Spoken answers: the browser's words go into the field, for Ana to check.
    await student.getByRole('button', { name: new RegExp(t('skills.speakAnswer')) }).click();
    await expect(student.getByLabel('Why do we have day and night?')).toHaveValue(spokenWords);
    expect(await axe(student)).toEqual([]);
    await student.screenshot({
      path: test.info().outputPath(`supports-student-${locale}.png`),
      fullPage: true,
    });
    await student.getByRole('button', { name: t('student.submit') }).click();
    await expect(
      student
        .getByRole('status')
        .filter({ hasText: t('student.submitted', { date: '' }).split(' ')[0] ?? '' }),
    ).toBeVisible();
    await student.context().close();

    // Ben has no supports: the reading tools are there for him, the work tools are not.
    const classmate = await studentPage(browser, ben);
    await expect(classmate.getByTestId('reading-tools')).not.toHaveClass(/rt-font-easy/);
    await classmate.getByRole('link', { name: title }).click();
    await expect(classmate.getByTestId('calculator')).toHaveCount(0);
    await expect(classmate.getByTestId('question-progress')).toHaveCount(0);
    await expect(classmate.getByRole('button', { name: t('student.submit') })).toBeVisible();
    await classmate.context().close();
  });
}
