import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, locales, type Locale } from '@thp/i18n';
import type { Diagram, LessonPart } from '@thp/domain';
import { fillCourseLessons } from './database.ts';
import {
  classWithStudents,
  openFold,
  openFromMenu,
  openMore,
  signUp,
  studentLink,
  uniqueEmail,
} from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** Nothing runs off the side of a small phone; a failure names what does. */
async function fitsPhone(page: Page): Promise<void> {
  await page.setViewportSize({ width: 320, height: 720 });
  const tooWide = await page.evaluate(() =>
    document.documentElement.scrollWidth <= window.innerWidth
      ? []
      : [...document.querySelectorAll('main *')]
          .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1)
          .map((el) => `${el.tagName}.${el.getAttribute('class') ?? ''}#${el.id}`),
  );
  expect(tooWide).toEqual([]);
  await page.setViewportSize({ width: 1280, height: 720 });
}

const shot = (page: Page, name: string) =>
  page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true });

/** A real, tiny PNG: one pixel. */
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const s = (key: string) => t(`courses.student.${key}` as Parameters<typeof t>[0]);

  test(`a course goes from a title to a student who finishes it (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(300_000);
    await signUp(page, locale, uniqueEmail('course'));
    const classPath = await classWithStudents(page, locale);
    const link = await studentLink(page, locale, classPath, 'Ana');

    // The menu opens Courses, which says what to do first.
    await openFromMenu(page, locale, t('courses.nav'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('courses.title'));
    await expect(page.getByTestId('next-step')).toContainText(t('courses.empty'));
    await page.getByRole('link', { name: t('courses.create') }).click();

    // Nothing is guessed: without a subject and a grade the form says so and keeps the title.
    const start = page.getByRole('form', { name: t('courses.create') });
    await start.getByLabel(t('courses.name')).fill('Fractions around us');
    await start.getByRole('button', { name: t('courses.suggest') }).click();
    await expect(start.locator('#course-subject-error')).toBeVisible();
    await expect(start.getByLabel(t('courses.name'))).toHaveValue('Fractions around us');
    await start.getByLabel(t('assistant.subject')).selectOption('math');
    await start.getByRole('button', { name: t('courses.suggest') }).click();
    await expect(start.locator('#course-grade-error')).toBeVisible();
    await start.getByLabel(t('assistant.grade')).selectOption('3');
    await start.getByLabel(t('courses.units')).fill('2');
    expect(await axe(page)).toEqual([]);
    await fitsPhone(page);
    await openMore(start);
    await start.getByLabel(t('courses.lessonsPerUnit')).fill('2');
    await shot(page, `course-new-${locale}`);
    await start.getByRole('button', { name: t('courses.suggest') }).click();

    // AI suggests two units of two lessons, each with a real code of the school's list.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fractions around us', {
      timeout: 60_000,
    });
    const coursePage = new URL(page.url()).pathname;
    const lessons = page.getByTestId('course-lesson');
    await expect(lessons).toHaveCount(4);
    await expect(lessons.first()).toContainText('CCSS.Math');
    await expect(lessons.first()).toContainText(t('courses.state_empty'));
    await expect(page.getByText(t('courses.shareNeedsReady'))).toBeVisible();
    expect(await axe(page)).toEqual([]);

    // The teacher adds a lesson to the last unit, moves it up and deletes another.
    const lastAdd = page.getByRole('form', { name: t('courses.addLesson') }).last();
    await lastAdd.getByRole('button').click();
    await expect(lastAdd.getByText(t('errors.required'))).toBeVisible();
    await lastAdd.getByRole('textbox').fill('Halves by hand');
    await lastAdd.getByRole('button').click();
    await expect(lessons).toHaveCount(5);
    await lessons.last().locator('.course-change > summary').click();
    await lessons
      .last()
      .getByRole('button', { name: t('courses.moveUp', { title: 'Halves by hand' }) })
      .click();
    await expect(lessons.nth(3)).toContainText('Halves by hand');
    await lessons.last().locator('.course-change > summary').click();
    await lessons.last().locator('.course-change details > summary').click();
    await lessons
      .last()
      .getByRole('button', { name: t('courses.removeYes') })
      .click();
    await expect(lessons).toHaveCount(4);
    await expect(lessons.last()).toContainText('Halves by hand');

    // AI writes the first lesson with a diagram and an illustration.
    await lessons
      .first()
      .getByRole('button', { name: t('courses.write') })
      .click();
    const editor = page.getByRole('form', { name: t('courses.editor') });
    await expect(editor).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('.course-state')).toHaveText(t('courses.state_check'));
    const drawn = editor.getByRole('img', {
      name: 'A circle in 4 equal parts, 3 of them shaded',
    });
    await expect(drawn).toBeVisible();
    const illustration = editor.getByRole('img', { name: 'Two friends share a pizza' });
    await expect(illustration).toBeVisible();
    await expect
      .poll(() => illustration.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await expect(editor.getByText(t('courses.madeWithAi'))).toBeVisible();
    await expect(
      editor.getByRole('button', { name: t('courses.newWithAi') }).first(),
    ).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await fitsPhone(page);

    // A diagram is changed by its numbers; one that cannot be drawn says so and is not saved.
    const fraction = editor.getByRole('group', { name: t('courses.picture', { n: 2 }) });
    const lines = fraction.getByLabel(t('courses.fractionLines'));
    await lines.fill('5/4');
    await expect(fraction.getByText(t('courses.diagramBroken'))).toBeVisible();
    await editor.getByRole('button', { name: t('courses.saveLesson'), exact: true }).click();
    await expect(editor.getByRole('alert').first()).toContainText(t('courses.diagramBroken'));
    await lines.fill('2/4');
    await expect(drawn).toBeVisible();
    // Its words may be out of date now, and the page says so until they are looked at.
    await expect(fraction.getByText(t('courses.altCheck'))).toBeVisible();
    await lines.fill('3/4');
    await fraction.getByLabel(t('courses.alt')).fill('A circle in 4 equal parts, 3 of them shaded');
    await expect(editor.getByText(t('courses.unsaved'))).toBeVisible();

    // Another illustration: one box, one button, and its description follows it.
    const scenePart = editor.getByRole('group', { name: t('courses.picture', { n: 4 }) });
    await scenePart.getByRole('button', { name: t('courses.newWithAi') }).click();
    const scene = scenePart.getByLabel(t('courses.scene'));
    await expect(scene).toHaveValue('Two friends share a pizza');
    await scene.fill('A fair slice for everyone');
    await scenePart.getByRole('button', { name: t('courses.make'), exact: true }).click();
    const remade = scenePart.getByRole('img', { name: 'A fair slice for everyone' });
    await expect(remade).toBeVisible({ timeout: 60_000 });
    await expect(scenePart.getByLabel(t('courses.alt'))).toHaveValue('A fair slice for everyone');
    await expect(scene).toBeHidden();
    // The optional words wait under More options.
    await expect(scenePart.getByLabel(t('courses.caption'))).toBeHidden();
    expect(await axe(page)).toEqual([]);
    await fitsPhone(page);

    await editor.getByRole('button', { name: t('courses.saveReady') }).click();
    await expect(editor.getByText(t('courses.readyNow'))).toBeVisible();
    await expect(page.locator('.course-state')).toHaveText(t('courses.state_ready'));

    // Sources: trusted pages for this lesson, and one of the teacher's own.
    await page.getByRole('button', { name: t('courses.find') }).click();
    const sources = page.getByRole('list', { name: t('courses.sources') });
    await expect(sources.getByRole('link', { name: /Smithsonian/u })).toBeVisible({
      timeout: 60_000,
    });
    await page.locator('details.more-options').last().locator('summary').click();
    const own = page.getByRole('form', { name: t('courses.addSource') });
    await own.getByLabel(t('courses.sourceTitle')).fill('Our math book, page 12');
    await own.getByRole('button', { name: t('courses.addSourceYes') }).click();
    await expect(sources).toContainText('Our math book, page 12');
    await shot(page, `course-lesson-${locale}`);

    // The preview shows what students will see, and sends nothing.
    await page.getByRole('link', { name: t('courses.preview') }).click();
    await expect(page.getByText(t('courses.previewNote'))).toBeVisible();
    await expect(page.getByRole('button', { name: s('checkAnswers') })).toBeDisabled();
    expect(await axe(page)).toEqual([]);

    // The last lesson is written by hand: words, an uploaded picture and a question.
    await page.goto(coursePage);
    await page.getByRole('link', { name: 'Halves by hand', exact: true }).click();
    await expect(page.getByText(t('courses.orByHand'))).toBeVisible();
    await editor.getByRole('button', { name: t('courses.saveReady') }).click();
    await expect(editor.getByRole('alert')).toContainText(t('courses.needContent'));
    await editor.getByRole('button', { name: t('courses.addText') }).click();
    await editor
      .getByRole('textbox', { name: t('courses.text', { n: 1 }) })
      .pressSequentially('Two equal parts make a whole.');
    await editor.getByRole('button', { name: t('courses.addPicture') }).click();
    // Three ways, in sight above the bar that stays at the bottom.
    const bar = await editor.locator('.save-bar').boundingBox();
    for (const way of ['courses.choiceAi', 'courses.choiceDiagram'] as const) {
      const choice = editor.getByRole('button', { name: t(way) });
      await expect(choice).toBeVisible();
      const box = await choice.boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(bar?.y ?? 0);
    }
    expect(await axe(page)).toEqual([]);
    await fitsPhone(page);
    await shot(page, `course-choices-${locale}`);
    await editor
      .getByLabel(t('courses.choiceUpload'))
      .setInputFiles({ name: 'halves.png', mimeType: 'image/png', buffer: png });
    const photo = editor.getByRole('group', { name: t('courses.picture', { n: 2 }) });
    // Every picture needs its description, for students who can't see it.
    await expect(photo.getByLabel(t('courses.alt'))).toBeVisible();
    await editor.getByRole('button', { name: t('courses.saveReady') }).click();
    await expect(photo.getByRole('alert')).toBeVisible();
    await photo.getByLabel(t('courses.alt')).fill('An apple cut in two');
    await editor.getByRole('button', { name: t('courses.addQuestion') }).click();
    const question = editor.getByRole('group', { name: t('courses.question', { n: 1 }) });
    await question.getByLabel(t('courses.prompt'), { exact: true }).fill('How many halves?');
    await question.getByLabel(t('courses.answer', { n: 1 }), { exact: true }).fill('Three');
    await question.getByLabel(t('courses.answer', { n: 2 }), { exact: true }).fill('Two');
    await question.getByRole('radio', { name: t('courses.isRight', { n: 2 }) }).check();
    await editor.getByRole('button', { name: t('courses.saveReady') }).click();
    await expect(editor.getByText(t('courses.readyNow'))).toBeVisible();

    // Shared with the class, one lesson after another.
    await page.goto(coursePage);
    await openFold(page, t('courses.details'));
    const details = page.getByRole('form', { name: t('courses.details') });
    await details.getByLabel(t('courses.inOrder')).check();
    await details.getByRole('button', { name: t('courses.save') }).click();
    await expect(details.getByRole('status')).toHaveText(t('courses.saved'));
    const share = page.getByRole('form', { name: t('courses.share') });
    await share.getByText('Historia 6').click();
    await share.getByRole('button', { name: t('courses.shareSave') }).click();
    await expect(share.getByRole('status')).toHaveText(t('courses.shareSaved', { count: 1 }));
    expect(await axe(page)).toEqual([]);
    await fitsPhone(page);
    await shot(page, `course-page-${locale}`);

    // Ana sees the two ready lessons; the second waits for the first.
    const student = await (await browser.newContext()).newPage();
    await student.goto(link);
    const yours = student.getByRole('region', { name: s('yours') });
    await expect(yours).toContainText(t('courses.doneOf', { done: 0, total: 2 }));
    expect(await axe(student)).toEqual([]);
    await yours.getByRole('link', { name: 'Fractions around us' }).click();
    await expect(student.getByText(s('locked'))).toBeVisible();
    expect(await axe(student)).toEqual([]);
    await fitsPhone(student);
    await shot(student, `course-student-${locale}`);
    await student.getByRole('link', { name: /^(Start|Empezar):/u }).click();

    await expect(
      student.getByRole('img', { name: 'A circle in 4 equal parts, 3 of them shaded' }),
    ).toBeVisible();
    const seen = student.getByRole('img', { name: 'A fair slice for everyone' });
    await seen.scrollIntoViewIfNeeded();
    await expect
      .poll(() => seen.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    await expect(student.getByText('Our math book, page 12')).toBeVisible();
    expect(await axe(student)).toEqual([]);
    await fitsPhone(student);
    await shot(student, `course-student-lesson-${locale}`);
    // A question sits inside its box on a small phone, however many lines it needs.
    await student.setViewportSize({ width: 320, height: 720 });
    const asked = student.locator('.course-question');
    await expect(asked).toHaveCount(3);
    for (const box of await asked.all()) {
      const frame = await box.boundingBox();
      const words = await box.locator('legend').boundingBox();
      expect(words?.y ?? 0).toBeGreaterThan(frame?.y ?? Infinity);
    }
    await shot(student, `course-questions-phone-${locale}`);
    await student.setViewportSize({ width: 1280, height: 720 });
    const check = student.getByRole('button', { name: s('checkAnswers') });
    await check.click();
    await expect(student.getByText(s('chooseAll'))).toBeVisible();
    await student.getByRole('button', { name: '1/4' }).click();
    await student.getByRole('button', { name: 'All parts' }).click();
    await student.getByRole('button', { name: 'Yes' }).click();
    await check.click();
    await expect(student.getByRole('status')).toContainText(
      t('courses.student.score', { score: 2, total: 3 }),
    );
    await expect(student.getByRole('status')).toContainText('3/4');
    await student.getByRole('link', { name: /Halves by hand/u }).click();
    await expect(student.getByRole('heading', { level: 1 })).toHaveText('Halves by hand');
    await expect(student.getByRole('img', { name: 'An apple cut in two' })).toBeVisible();
    await student.getByRole('button', { name: 'Two' }).click();
    await check.click();
    await expect(student.getByRole('status')).toContainText(s('finished'));
    await student.getByRole('link', { name: s('backToCourse') }).click();
    await expect(student.getByText(t('courses.doneOf', { done: 2, total: 2 }))).toBeVisible();
    await student.context().close();

    // The teacher sees who finished; the course plans its standards on the class's map.
    await page.goto(coursePage);
    await page.getByRole('link', { name: t('courses.progress') }).click();
    const ana = page.getByRole('row', { name: /Ana Zayas/u });
    await expect(ana).toContainText(t('courses.doneOf', { done: 2, total: 2 }));
    await expect(ana).toContainText(t('courses.allDone'));
    await expect(page.getByRole('row', { name: /Ben Acosta/u })).toContainText(
      t('courses.notStarted'),
    );
    expect(await axe(page)).toEqual([]);
    await fitsPhone(page);
    await page.goto(`${classPath}/standards`);
    await expect(page.getByText(t('courses.mapCourses', { count: 1 })).first()).toBeVisible();

    // A copy for next year starts with nobody; deleting it leaves the first one.
    await page.goto(coursePage);
    await openFold(page, t('courses.copy'));
    await page.getByRole('button', { name: t('courses.copy'), exact: true }).click();
    const copyTitle = t('courses.copyTitle', { title: 'Fractions around us' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(copyTitle);
    await openFold(page, t('courses.delete'));
    await page.getByRole('button', { name: t('courses.deleteYes') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('courses.title'));
    await expect(page.getByRole('link', { name: copyTitle })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Fractions around us' })).toBeVisible();
    await expect(page.getByText(t('courses.sharedWith', { count: 1 }))).toBeVisible();
    expect(await axe(page)).toEqual([]);
  });
}

test('a course outlined by hand opens a presentation, and hides from students again', async ({
  page,
  browser,
}) => {
  test.setTimeout(180_000);
  const t = createTranslator('en');
  await signUp(page, 'en', uniqueEmail('course-own'));
  const classPath = await classWithStudents(page, 'en');
  const link = await studentLink(page, 'en', classPath, 'Ben');

  // A presentation of the teacher's, to open from a lesson.
  await page.goto('/en/app/presentations');
  await page.getByLabel(t('presentations.name')).fill('Water slides');
  await page.getByRole('button', { name: t('presentations.create') }).click();
  await expect(page).toHaveURL(/\/presentations\/[^/]+$/u);

  await page.goto('/en/app/courses/new');
  const start = page.getByRole('form', { name: t('courses.create') });
  await start.getByLabel(t('courses.name')).fill('Water');
  await start.getByLabel(t('assistant.subject')).selectOption('science');
  await start.getByLabel(t('assistant.grade')).selectOption('4');
  await start.getByLabel(t('courses.units')).fill('1');
  await start.getByRole('button', { name: t('courses.byHand') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Water');
  // Common Core has no science: the page says so instead of showing nothing.
  await openFold(page, t('courses.standardsNone'));
  await expect(page.getByText(t('courses.unlisted'))).toBeVisible();

  const add = page.getByRole('form', { name: t('courses.addLesson') });
  await add.getByRole('textbox').fill('The water cycle');
  await add.getByRole('button').click();
  await page.getByRole('link', { name: 'The water cycle', exact: true }).click();
  const editor = page.getByRole('form', { name: t('courses.editor') });
  await editor.getByLabel(t('courses.material')).selectOption({ label: 'Water slides' });
  await editor.getByRole('button', { name: t('courses.addMaterial') }).click();
  await editor.getByRole('button', { name: t('courses.addPicture') }).click();
  await editor.getByRole('button', { name: t('courses.choiceDiagram') }).click();
  await editor.getByLabel(t('courses.diagramKind')).selectOption('cycle');
  await editor.getByLabel(t('courses.stepLines')).fill('Sun warms water\nClouds form\nRain falls');
  await editor.getByLabel(t('courses.alt')).fill('The water cycle in three steps');
  await expect(editor.getByRole('img', { name: 'The water cycle in three steps' })).toBeVisible();
  // A picture from AI: choose it, say what it shows, make it. Its description comes with it.
  await editor.getByRole('button', { name: t('courses.addPicture') }).click();
  await editor.getByRole('button', { name: t('courses.choiceAi') }).click();
  const scene = editor.getByLabel(t('courses.scene'));
  await expect(scene).toBeFocused();
  await expect(editor.getByRole('button', { name: t('courses.make'), exact: true })).toBeDisabled();
  await page.keyboard.type('A girl walking a dog');
  await editor.getByRole('button', { name: t('courses.make'), exact: true }).click();
  await expect(editor.getByRole('img', { name: 'A girl walking a dog' })).toBeVisible({
    timeout: 60_000,
  });
  await editor.getByRole('button', { name: t('courses.saveReady') }).click();
  await expect(editor.getByText(t('courses.readyNow'))).toBeVisible();
  await shot(page, 'course-picture-from-ai');

  await page.getByRole('link', { name: '← Water' }).click();
  const share = page.getByRole('form', { name: t('courses.share') });
  await share.getByText('Historia 6').click();
  await share.getByRole('button', { name: t('courses.shareSave') }).click();
  await expect(share.getByRole('status')).toBeVisible();

  const student = await (await browser.newContext()).newPage();
  await student.goto(link);
  await student.getByRole('link', { name: 'Start: The water cycle' }).click();
  await expect(student.getByRole('heading', { level: 1 })).toHaveText('The water cycle');
  const lessonUrl = student.url();
  await expect(student.getByRole('img', { name: 'The water cycle in three steps' })).toBeVisible();
  await student.getByRole('link', { name: 'Water slides' }).click();
  await expect(student.getByRole('heading', { level: 1 })).toHaveText('Water slides');
  expect(await axe(student)).toEqual([]);
  await fitsPhone(student);
  await student.getByRole('link', { name: t('courses.student.slidesDone'), exact: true }).click();
  // Without questions, one button finishes the lesson.
  await student.getByRole('button', { name: t('courses.student.finish') }).click();
  await expect(student.getByRole('status')).toContainText(t('courses.student.finished'));

  // Hidden again: the student is told, with the way back, and the course is off their page.
  await page.getByRole('link', { name: 'The water cycle', exact: true }).click();
  await editor.getByRole('button', { name: t('courses.takeBack') }).click();
  await expect(editor.getByText(t('courses.draftNow'))).toBeVisible();
  await student.goto(lessonUrl);
  await expect(student.getByText(t('courses.student.closed'))).toBeVisible();
  await student.getByRole('link', { name: t('courses.student.backHome') }).click();
  await expect(student.getByRole('region', { name: t('courses.student.yours') })).toHaveCount(0);
  await student.context().close();
});

/** One of each kind of diagram, with words as long as they may be. */
const diagrams: readonly Diagram[] = [
  {
    kind: 'fraction',
    shape: 'circle',
    fractions: [
      { shaded: 5, parts: 8 },
      { shaded: 1, parts: 1 },
    ],
  },
  { kind: 'fraction', shape: 'bar', fractions: [{ shaded: 7, parts: 24 }] },
  { kind: 'number_line', from: 0, to: 1, step: 0.25, points: [{ at: 0.75, label: '3/4' }] },
  {
    kind: 'number_line',
    from: -10,
    to: 10,
    step: 1,
    points: [
      { at: -4, label: 'The temperature in the morning' },
      { at: 6, label: 'The temperature in the afternoon' },
    ],
  },
  {
    kind: 'bar_chart',
    bars: [
      { label: 'Kindergartenkinder', value: 12 },
      { label: 'Cats', value: 4.5 },
      { label: 'None', value: 0 },
    ],
  },
  {
    kind: 'shapes',
    shapes: [
      { shape: 'triangle', label: '3 sides' },
      { shape: 'right_triangle', label: 'One right angle' },
      { shape: 'parallelogram', label: 'Two pairs of parallel sides' },
      { shape: 'trapezoid', label: 'One pair' },
      { shape: 'octagon', label: '8 sides' },
      { shape: 'circle', label: 'No sides' },
    ],
  },
  {
    kind: 'timeline',
    events: [
      { when: '1957', what: 'The first satellite goes around the Earth.' },
      { when: '1969', what: 'People walk on the Moon for the first time.' },
    ],
  },
  { kind: 'cycle', steps: ['Evaporation', 'Condensation', 'Precipitation', 'Collection'] },
  { kind: 'process', steps: ['Read the problem', 'Draw it', 'Solve it'] },
];

const everyDiagram: readonly LessonPart[] = [
  { id: 'words', kind: 'text', text: 'Look at **each** picture:\n\n- one\n- two' },
  ...diagrams.map((diagram, i): LessonPart => ({
    id: `part-${String(i)}`,
    kind: 'picture',
    picture: {
      id: `picture-${String(i)}`,
      figure: { kind: 'diagram', diagram },
      alt: `Diagram ${String(i + 1)}`,
      caption: null,
      credit: null,
    },
  })),
];

test('every course page fits a small phone in every language, with every kind of diagram', async ({
  page,
  browser,
}) => {
  test.setTimeout(300_000);
  const t = createTranslator('en');
  await signUp(page, 'en', uniqueEmail('course-phone'));
  const classPath = await classWithStudents(page, 'en');
  const link = await studentLink(page, 'en', classPath, 'Ana');
  await page.goto('/en/app/courses/new');
  const start = page.getByRole('form', { name: t('courses.create') });
  await start.getByLabel(t('courses.name')).fill('Pictures that explain');
  await start.getByLabel(t('assistant.subject')).selectOption('math');
  await start.getByLabel(t('assistant.grade')).selectOption('3');
  await start.getByLabel(t('courses.units')).fill('1');
  await start.getByRole('button', { name: t('courses.byHand') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pictures that explain');
  const add = page.getByRole('form', { name: t('courses.addLesson') });
  await add.getByRole('textbox').fill('Every kind');
  await add.getByRole('button').click();
  await expect(page.getByTestId('course-lesson')).toHaveCount(1);
  const courseId = page.url().split('/').at(-1) ?? '';
  await fillCourseLessons(courseId, everyDiagram);
  await page.reload();
  const share = page.getByRole('form', { name: t('courses.share') });
  await share.getByText('Historia 6').click();
  await share.getByRole('button', { name: t('courses.shareSave') }).click();
  await expect(share.getByRole('status')).toBeVisible();
  await page.getByRole('link', { name: 'Every kind', exact: true }).click();
  await expect(page.getByRole('form', { name: t('courses.editor') })).toBeVisible();
  const lessonId = page.url().split('/').at(-1) ?? '';

  const student = await (await browser.newContext()).newPage();
  const token = new URL(link).pathname.split('/').at(-1) ?? '';
  for (const locale of locales) {
    const course = `/${locale}/app/courses/${courseId}`;
    for (const path of [
      `/${locale}/app/courses`,
      `/${locale}/app/courses/new`,
      course,
      `${course}/progress`,
      `${course}/lessons/${lessonId}`,
      `${course}/lessons/${lessonId}/preview`,
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await fitsPhone(page);
    }
    const page1 = `/${locale}/s/${token}`;
    for (const path of [
      page1,
      `${page1}/courses/${courseId}`,
      `${page1}/courses/${courseId}/${lessonId}`,
    ]) {
      await student.goto(path);
      await expect(student.getByRole('heading', { level: 1 })).toBeVisible();
      await fitsPhone(student);
    }
    if (locale === 'en' || locale === 'de') {
      await shot(student, `course-diagrams-${locale}`);
      await student.setViewportSize({ width: 360, height: 740 });
      await shot(student, `course-diagrams-phone-${locale}`);
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(course);
      await shot(page, `course-phone-${locale}`);
      await page.goto(`${course}/lessons/${lessonId}`);
      await shot(page, `course-editor-phone-${locale}`);
      await page.setViewportSize({ width: 1280, height: 720 });
    }
  }
  expect(await axe(student)).toEqual([]);
  await student.context().close();
});
