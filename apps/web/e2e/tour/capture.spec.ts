import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createTranslator, locales } from '@thp/i18n';
import { tourSteps, type TourChapterId } from '../../src/server/demo-tour.ts';
import {
  freeSchoolName,
  makeSchoolAdmin,
  resetSampleSchoolLimit,
  setPreviewOf,
} from '../database.ts';
import { quizPdf } from '../grading-helpers.ts';
import {
  confirmEmail,
  issuedLink,
  nameSchool,
  password,
  studentTab,
  openFold,
  openMore,
} from '../helpers.ts';
import { postDocument, sendBack } from '../document-helpers.ts';
import { replyToFamily, writeToTeacher } from '../message-helpers.ts';
import { fillApplication, openApplications, setApplicationStatus } from '../admission-helpers.ts';
import { fillLunchWeek, lunchWeek } from '../lunch-helpers.ts';
import { addSchoolDay, daysFromToday, postAnnouncement } from '../school-news-helpers.ts';
import { riversideCrest } from './tour-logo.ts';
import { scrollTo, windowFor, writeManifest } from './tour-kit.ts';
import { tourWords, type TourWords } from './tour-words.ts';
import { answerRequest, askFamilies } from '../consent-helpers.ts';
import { jobResult, reveal, take, takesChapter, worker, type Tour } from './tour-state.ts';
import { courses } from './tour-courses.ts';
import { students } from './tour-students.ts';
import { familyCards, project, studyHelper } from './tour-two.ts';
import { growth, leaders } from './tour-leaders.ts';

// Retakes every screenshot of the /demo tour: `pnpm tour:capture` (all languages) or
// `TOUR_LOCALES=en pnpm tour:capture`; `TOUR_CHAPTERS=courses` takes one chapter. One teacher per language walks through the app with the
// sample class and a few made-up students; nothing here is a real person.

const chosen = (process.env.TOUR_LOCALES ?? '').split(/[\s,]+/u).filter(Boolean);
const tourLocales = locales.filter((l) => chosen.length === 0 || chosen.includes(l));

/** Made-up students for the imported class, with the optional columns filled in. */
const rosterOf = (words: TourWords) =>
  [
    'First name,Last name,Parent email,Accommodations',
    `Lucía,Ortiz,lucia.family@example.com,${words.needs[0]}`,
    'Mateo,Rivera,rivera.family@example.com,',
    `Emma,Chen,chen.family@example.com,${words.needs[1]}`,
    'Noah,Williams,williams.family@example.com,',
    'Valentina,Cruz,cruz.family@example.com,',
    `Liam,Santos,santos.family@example.com,${words.needs[2]}`,
    'Camila,Torres,torres.family@example.com,',
    'Ethan,Morales,morales.family@example.com,',
  ].join('\n');

/** The chapters after the first, in the order they build on each other. */
const chapters: readonly (readonly [TourChapterId, (tour: Tour) => Promise<void>])[] = [
  ['classes', classes],
  ['planning', planning],
  ['assistant', assistant],
  ['presentations', presentations],
  ['prep', prep],
  ['assignments', assignments],
  ['gradebook', gradebook],
  ['students', students],
  ['games', games],
  ['live', live],
  ['learning', learning],
  ['families', families],
  ['substitutes', substitutes],
  ['connections', connections],
  ['schools', schools],
  ['growth', growth],
  ['courses', courses],
];

for (const locale of tourLocales) {
  test(`tour screenshots (${locale})`, async ({ browser }) => {
    test.setTimeout(30 * 60_000);
    const context = await windowFor(browser, locale, 'desktop');
    const tour: Tour = {
      locale,
      t: createTranslator(locale),
      words: tourWords[locale],
      page: await context.newPage(),
      browser,
      taken: new Map(),
      sampleClass: '',
      importedClass: '',
      links: new Map(),
    };

    // Every chapter needs the first one's account and sample class.
    await test.step('getting started', () => gettingStarted(tour));
    for (const [chapter, takeIt] of chapters) {
      if (takesChapter(chapter)) await test.step(chapter, () => takeIt(tour));
    }

    const wanted = tourSteps.filter((s) => takesChapter(s.chapter)).map((s) => s.id);
    expect(wanted.length).toBeGreaterThan(0);
    expect(wanted.filter((id) => !tour.taken.has(id))).toEqual([]);
    writeManifest(locale, tour.taken);
    await context.close();
  });
}

/** A visitor's sample school, in its own window so the tour's teacher stays signed in. */
async function trySample(tour: Tour) {
  const { t, locale } = tour;
  const context = await windowFor(tour.browser, locale, 'desktop');
  const page = await context.newPage();
  await resetSampleSchoolLimit();
  await page.goto(`/${locale}/try`);
  await page.getByRole('button', { name: t('sampleSchool.start') }).click();
  const bar = page.getByTestId('sample-bar');
  await expect(bar).toBeVisible();
  await take(tour, 'trySample', { page, focus: bar });
  await context.close();
}

async function gettingStarted(tour: Tour) {
  const { page, t, locale } = tour;
  const email = `maria.rivera+${randomUUID().slice(0, 8)}@school.edu`;
  await page.goto(`/${locale}/signup`);
  await page.getByLabel(t('auth.name'), { exact: true }).fill('María Rivera');
  // The screenshot shows a tidy made-up address; the account uses a unique one.
  await page.getByLabel(t('auth.email'), { exact: true }).fill('maria.rivera@riverside.edu');
  await page.getByLabel(t('auth.password'), { exact: true }).fill(password);
  await page.getByLabel(t('auth.adultConfirm')).check();
  await take(tour, 'signup');
  await page.getByLabel(t('auth.email'), { exact: true }).fill(email);
  await page.getByRole('button', { name: t('auth.createAccount') }).click();
  await freeSchoolName(tour.words.schoolName);
  await nameSchool(page, locale, tour.words.schoolName);
  await confirmEmail(page, locale, email);
  await makeSchoolAdmin(email);
  // TeacherHubPro 2.0 is switched on per school; the tour shows it.
  await setPreviewOf(email, true);

  await page.goto(`/${locale}/app`);
  await expect(page.getByTestId('school-name')).toHaveText(tour.words.schoolName);

  await page.goto(`/${locale}/app`);
  await page.getByRole('button', { name: t('sample.add') }).click();
  await expect(page.getByTestId('sample-notice')).toBeVisible();
  tour.sampleClass = new URL(page.url()).pathname;
  await take(tour, 'sampleClass');
  await trySample(tour);

  await busyMorning(tour);
}

/**
 * The Command Center on a real morning: another teacher, in a window of their own, with two
 * classes today besides the sample one, and attendance taken in one of them.
 */
async function busyMorning(tour: Tour) {
  const { t, locale, words } = tour;
  const context = await windowFor(tour.browser, locale, 'desktop');
  const page = await context.newPage();
  const email = `maria.rivera+${randomUUID().slice(0, 8)}@school.edu`;
  await page.goto(`/${locale}/signup`);
  await page.getByLabel(t('auth.name'), { exact: true }).fill('María Rivera');
  await page.getByLabel(t('auth.email'), { exact: true }).fill(email);
  await page.getByLabel(t('auth.password'), { exact: true }).fill(password);
  await page.getByLabel(t('auth.adultConfirm')).check();
  await page.getByRole('button', { name: t('auth.createAccount') }).click();
  await nameSchool(page, locale, `${words.schoolName} ${randomUUID().slice(0, 4)}`);
  await confirmEmail(page, locale, email);
  await page.goto(`/${locale}/app`);
  await page.getByRole('button', { name: t('sample.add') }).click();
  await expect(page.getByTestId('sample-notice')).toBeVisible();
  await page.goto(`${new URL(page.url()).pathname}/attendance`);
  await page.getByRole('button', { name: t('attendance.submit'), exact: true }).click();
  await expect(page.getByTestId('day-status')).toHaveText(t('attendance.dayStatus_submitted'));

  const classes = [
    { name: t('morning.class1'), period: '2', from: '09:00', to: '09:50' },
    { name: t('morning.class2'), period: '3', from: '10:15', to: '11:05' },
  ];
  for (const { name, period, from, to } of classes) {
    await page.goto(`/${locale}/app/classes`);
    const form = page.getByRole('form', { name: t('classes.newClass') });
    await form.getByLabel(t('classes.name')).fill(name);
    await form.getByLabel(t('classes.period')).fill(period);
    await form.getByLabel(t('classes.startTime')).fill(from);
    await form.getByLabel(t('classes.endTime')).fill(to);
    await form.getByRole('button', { name: t('classes.create') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
    const roster = page.getByRole('form', { name: t('students.importTitle') });
    await roster.getByLabel(t('students.file')).setInputFiles({
      name: 'roster.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(`${rosterOf(words)}\n`, 'utf8'),
    });
    await roster.getByRole('button', { name: t('students.import') }).click();
    await expect(page.getByRole('status')).toHaveText(t('students.imported', { count: 8 }));
  }

  await page.goto(`/${locale}/app`);
  const checklist = page.getByRole('button', { name: t('onboarding.dismiss') });
  if (await checklist.isVisible()) {
    await checklist.click();
    await expect(checklist).toHaveCount(0);
  }
  const help = page.getByRole('list', { name: t('commandCenter.atRisk') });
  await expect(help).toBeVisible();
  // The tour's own school has the tidy name; this one needed a name of its own.
  await page.getByTestId('school-name').evaluate((element, name) => {
    element.textContent = name;
  }, words.schoolName);
  await reveal(page.getByRole('main').locator('dl.stats'));
  await take(tour, 'commandCenter', { page, focus: help });
  await context.close();
}

async function classes(tour: Tour) {
  const { page, t, locale } = tour;
  await page.goto(`/${locale}/app/classes`);
  const form = page.getByRole('form', { name: t('classes.newClass') });
  await form.getByLabel(t('classes.name')).fill(tour.words.className);
  await form.getByRole('button', { name: t('classes.create') }).click();
  const importForm = page.getByRole('form', { name: t('students.importTitle') });
  await importForm.getByLabel(t('students.file')).setInputFiles({
    name: 'roster.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(`${rosterOf(tour.words)}\n`, 'utf8'),
  });
  await importForm.getByRole('button', { name: t('students.import') }).click();
  await expect(page.getByRole('status')).toHaveText(t('students.imported', { count: 8 }));
  tour.importedClass = new URL(page.url()).pathname;
  await take(tour, 'rosterImport');

  await page.getByRole('link', { name: `${t('students.edit')} Lucía Ortiz` }).click();
  await expect(page.getByLabel(t('students.accommodations'))).toBeVisible();
  await take(tour, 'accommodations');

  await page.goto(`${tour.importedClass}/gradebook`);
  await page.getByRole('button', { name: t('gradebook.useStandard') }).click();

  await page.goto(`${tour.sampleClass}/attendance`);
  const alex = page.getByRole('group', {
    name: t('attendance.statusFor', { name: `${t('sample.student1')} R.` }),
  });
  await alex.getByLabel(t('attendance.status_present')).check();
  const leo = page.getByRole('group', {
    name: t('attendance.statusFor', { name: `${t('sample.student3')} K.` }),
  });
  await leo.getByLabel(t('attendance.status_tardy')).check();
  await page
    .getByLabel(t('attendance.minutesLateFor', { name: `${t('sample.student3')} K.` }))
    .fill('5');
  await take(tour, 'attendance');
  await page.getByRole('button', { name: t('attendance.submit'), exact: true }).click();
  await expect(page.getByTestId('day-status')).toHaveText(t('attendance.dayStatus_submitted'));

  await page.goto(`${tour.sampleClass}/attendance/report`);
  await take(tour, 'attendanceReport');
}

async function planning(tour: Tour) {
  const { page, t, locale } = tour;
  await page.goto(`/${locale}/app/plans/new?kind=weekly`);
  await page
    .getByLabel(t('planner.class'), { exact: true })
    .selectOption({ label: t('sample.className') });
  await openMore(page);
  await page.getByLabel(t('planner.unit')).fill(t('sample.planUnit'));
  await page.getByLabel(t('planner.standardsList')).selectOption('pr');
  await page.getByLabel(t('planner.listSubject')).selectOption({ label: t('standards.pr_math') });
  await page.getByLabel(t('planner.listGrade')).selectOption('3');
  await page
    .getByRole('button', {
      name: `${t('planner.prChoose')}: ${t('standards.pr_math')}`,
    })
    .first()
    .click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await take(tour, 'planner', { focus: page.getByRole('dialog') });
  await page.keyboard.press('Escape');

  // The AI's form, with the Puerto Rico list chosen.
  await page.goto(`/${locale}/app/plans/draft`);
  await page.getByLabel(t('drafts.topic'), { exact: true }).fill(t('sample.planUnit'));
  await openMore(page);
  const list = page.getByLabel(t('planner.standardsList'), { exact: true });
  await list.selectOption({ label: t('standards.set_puerto_rico') });
  await list.evaluate((field) => {
    field.scrollIntoView({ block: 'center' });
  });
  await take(tour, 'schoolStandards', { focus: list });
  await findState(tour);
  await ownStandards(tour);

  await page.goto(`/${locale}/app/plans`);
  await page
    .getByRole('link', { name: t('sample.planUnit') })
    .first()
    .click();
  await page.getByRole('link', { name: t('planner.print') }).click();
  await take(tour, 'planPrint');

  await page.goto(`/${locale}/app/curriculum`);
  const guide = page.getByRole('form', { name: t('curriculum.addHeading') });
  await guide.getByLabel(t('curriculum.col_subject')).selectOption('math');
  await guide.getByLabel(t('curriculum.col_grade')).selectOption('3');
  await guide.getByLabel(t('curriculum.guideTitle')).fill(tour.words.guideTitle);
  await guide.getByLabel(t('curriculum.text')).fill(tour.words.guideText);
  await guide.getByRole('button', { name: t('curriculum.upload') }).click();
  await expect(page.getByTestId('curriculum-row').first()).toContainText(
    t('curriculum.status_ready'),
    worker,
  );
  await take(tour, 'curriculum');

  await page.goto(`/${locale}/app/templates`);
  await take(tour, 'templates');
}

/** The school's own list, checked and ready. It is not saved, so later screens stay the same. */
/** Settings, where a school finds its state. Nothing is saved. */
async function findState(tour: Tour) {
  const { page, t, locale } = tour;
  await page.goto(`/${locale}/app/settings`);
  const finder = page.getByRole('region', { name: t('stateFinder.title') });
  await finder.getByLabel(t('stateFinder.label'), { exact: true }).selectOption('TX');
  await finder.evaluate((section) => {
    section.scrollIntoView({ block: 'center' });
  });
  await take(tour, 'findState', { focus: finder });
}

async function ownStandards(tour: Tour) {
  const { page, t, locale, words } = tour;
  const [sacraments, stories, helping, hands] = words.ownStandards;
  const religion = t('assistant.subject_religion');
  const columns = ['code', 'description', 'subject', 'grade'] as const;
  await page.goto(`/${locale}/app/standards/own`);
  await page.getByLabel(t('ownStandards.name'), { exact: true }).fill(words.ownListName);
  await page
    .getByLabel(t('ownStandards.text'), { exact: true })
    .fill(
      [
        columns.map((column) => t(`ownStandards.col_${column}`)),
        ['REL.3.1', sacraments, religion, '3'],
        ['REL.3.2', stories, religion, '3'],
        ['REL.4.1', helping, religion, '4'],
        ['HEALTH.3.1', hands, t('assistant.subject_health'), '3'],
      ]
        .map((cells) => cells.join('\t'))
        .join('\n'),
    );
  await page.getByRole('button', { name: t('ownStandards.check') }).click();
  const allowed = page.getByLabel(t('ownStandards.allowed'), { exact: true });
  await allowed.check();
  const rows = page.getByRole('table', { name: t('ownStandards.rowsHeading') });
  await rows.evaluate((table) => {
    table.scrollIntoView({ block: 'center' });
  });
  await take(tour, 'ownStandards', { focus: rows });
}

async function assistant(tour: Tour) {
  const { page, t, locale } = tour;
  await page.goto(`/${locale}/app/assistant`);
  const form = page.getByRole('form', { name: t('assistant.title') });
  await form.getByLabel(t('assistant.type')).selectOption('worksheet');
  await form.getByLabel(t('assistant.topic'), { exact: true }).fill(t('sample.day3Theme'));
  await openMore(form);
  await form.getByLabel(t('esl.label')).check();
  await take(tour, 'assistantForm', { focus: form.getByLabel(t('esl.label')) });
  await form.getByRole('button', { name: t('assistant.submit') }).click();
  await jobResult(page, /\/assistant\/[^/]+$/u);
  await expect(page).not.toHaveURL(/\/jobs\//u);
  await take(tour, 'assistantResult');

  await page.getByRole('button', { name: t('sources.add') }).click();
  const sources = page.getByRole('region', { name: t('sources.title'), exact: true });
  await expect(async () => {
    await page.reload();
    await expect(sources).toBeVisible({ timeout: 1000 });
  }).toPass({ ...worker, intervals: [5000] });
  await scrollTo(page, '.generation-sources');
  await take(tour, 'assistantSources');

  await page.goto(`/${locale}/app/rubrics`);
  const draft = page.getByRole('form', { name: t('rubrics.aiDraft') });
  await draft.getByLabel(t('rubrics.topic')).fill(t('sample.explainPrompt'));
  await draft.getByRole('button', { name: t('rubrics.generate') }).click();
  await page.getByRole('button', { name: t('rubrics.keep') }).click(worker);
  await expect(page.getByRole('form', { name: t('rubrics.editor') })).toBeVisible();
  await take(tour, 'rubric');
}

async function presentations(tour: Tour) {
  const { page, t, locale } = tour;
  await connectTools(tour);
  await page.goto(`/${locale}/app/presentations`);
  await page.getByRole('link', { name: t('presentations.generate') }).click();
  const form = page.getByRole('form', { name: t('presentations.generate') });
  await form.getByLabel(t('assistant.topic'), { exact: true }).fill(t('sample.planUnit'));
  await openMore(form);
  await form.getByLabel(t('presentations.slideCount')).fill('6');
  await form.getByRole('button', { name: t('presentations.draftSubmit') }).click();
  await page.getByRole('button', { name: t('presentations.keep') }).click(worker);
  await expect(page).toHaveURL(/\/presentations\/[^/]+$/u);
  await take(tour, 'presentation');
  await page
    .getByRole('list', { name: t('presentations.title') })
    .getByRole('button')
    .nth(5)
    .click();
  await expect(page.locator('.slide-preview .slide-activity-card')).toBeVisible();
  await take(tour, 'presentationActivity');
  const deck = page.url();
  await presentLive(tour);
  await page.goto(deck);
  await scrollTo(page, `section:has(h2:text-is("${t('presentations.classroomTitle')}"))`);
  await take(tour, 'presentationExport');
}

/** The slides shown live: three students answer the last slide's activity; results go up. */
async function presentLive(tour: Tour) {
  const { page, t, browser, locale } = tour;
  const form = page.getByRole('form', { name: t('lessons.presentLive') });
  await form.getByRole('button', { name: t('lessons.presentLive') }).click();
  const pin = (await page.getByTestId('lesson-pin').textContent())?.trim() ?? '';
  const phones = [];
  for (const name of (['sample.student1', 'sample.student2', 'sample.student3'] as const).map(
    (key) => t(key),
  )) {
    const phone = await windowFor(browser, locale, 'phone');
    const student = await phone.newPage();
    await student.goto(`/${locale}/play`);
    await student.getByLabel(t('play.pin')).fill(pin);
    await student.getByRole('button', { name: t('play.join') }).click();
    await student.getByRole('button', { name, exact: true }).click();
    phones.push({ phone, student });
  }
  await expect(page.getByText(t('lessons.joined', { count: 3 }))).toBeVisible();
  await page.getByRole('button', { name: t('lessons.start') }).click();
  // The AI puts its check on the last slide.
  for (let number = 2; number <= 6; number += 1) {
    await page.getByRole('button', { name: t('presentations.next') }).click();
    await expect(page.getByText(t('presentations.position', { number, total: 6 }))).toBeVisible();
  }
  for (const [index, { student }] of phones.entries()) {
    const choices = student.locator('.answer-grid button');
    await expect(student.getByRole('heading', { level: 2 })).toBeVisible();
    if ((await choices.count()) > 0) {
      await choices.nth(index === 2 ? 1 : 0).click();
    } else {
      await student
        .getByRole('textbox')
        .fill(t(index === 2 ? 'lessons.rating_2' : 'lessons.rating_3'));
      await student.getByRole('button', { name: t('lessons.send') }).click();
    }
    await expect(student.getByText(t('lessons.sent'))).toBeVisible();
  }
  await page.getByRole('button', { name: t('lessons.showResults') }).click();
  const results = page.getByRole('region', { name: t('lessons.results') });
  await expect(results).toBeVisible();
  await results.evaluate((el) => {
    el.scrollIntoView({ block: 'center' });
  });
  await take(tour, 'presentationLive', { focus: results });
  await page.getByRole('button', { name: t('lessons.end') }).click();
  for (const { phone } of phones) await phone.close();
  // After the lesson: the AI's draft of what the class misunderstood (the third student missed the check).
  await page.getByRole('link', { name: t('lessons.seeResults') }).click();
  await page
    .getByRole('form', { name: t('lessons.summaryTitle') })
    .getByRole('button', { name: t('lessons.summaryButton') })
    .click();
  await expect(page.getByRole('heading', { name: t('lessons.misunderstood') })).toBeVisible({
    timeout: 120_000,
  });
  await take(tour, 'lessonSummary');
}

/** Connects the local stand-ins for Google Classroom, Canva and Microsoft. */
async function connectTools(tour: Tour) {
  const { page, t, locale } = tour;
  await page.goto(`/${locale}/app/integrations`);
  await page.getByRole('link', { name: t('classroom.connect') }).click();
  await expect(page.getByRole('status')).toHaveText(t('classroom.connectedNotice'));
  await page
    .getByRole('region', { name: t('canva.title'), exact: true })
    .getByRole('link', { name: t('canva.connect') })
    .click();
  await expect(page.getByRole('status')).toHaveText(t('canva.connectedNotice'));
  await page
    .getByRole('region', { name: t('microsoft.title') })
    .getByRole('link', { name: t('microsoft.connect') })
    .click();
  await expect(page.getByRole('status')).toHaveText(t('microsoft.connectedNotice'));
}

async function prep(tour: Tour) {
  const { page, t, locale } = tour;
  await page.goto(`/${locale}/app/prep`);
  const form = page.getByRole('form', { name: t('prep.newTitle') });
  await form
    .getByLabel(t('prep.class'), { exact: true })
    .selectOption({ label: tour.words.className });
  await form.getByLabel(t('prep.prompt')).fill(tour.words.prepSentence);
  await form.getByLabel(t('prep.subject'), { exact: true }).selectOption('science');
  await form.getByLabel(t('prep.grade'), { exact: true }).selectOption('4');
  await form
    .getByLabel(t('prep.quizCategory'))
    .selectOption({ label: t('gradebook.standard_quiz') });
  await take(tour, 'prepStart', { focus: form.getByLabel(t('prep.prompt')) });
  await form.getByRole('button', { name: t('prep.start') }).click();
  await expect(page.getByTestId('prep-status')).toHaveText(t('prep.status_ready'), worker);
  await take(tour, 'prepReview', { focus: page.locator('.prep-preview') });
}

async function assignments(tour: Tour) {
  const { page, t, browser, locale } = tour;
  await page.goto(`${tour.sampleClass}/assignments`);
  await scrollTo(page, '#assignment-list-heading');
  await take(tour, 'assignmentList', {
    focus: page.getByRole('list', { name: t('assignmentsPage.title') }),
  });

  // A new assignment from the Assignments page goes straight to its questions.
  await page.goto(`${tour.importedClass}/assignments`);
  const title = tour.words.quizTitle;
  const form = page.getByRole('form', { name: t('gradebook.newAssignment') });
  await form.getByLabel(t('gradebook.assignmentTitle')).fill(title);
  await form
    .getByLabel(t('gradebook.category'), { exact: true })
    .selectOption({ label: t('gradebook.standard_test') });
  await form.getByRole('button', { name: t('gradebook.createAssignment') }).click();
  await expect(page).toHaveURL(/\/questions$/u);
  const importForm = page.getByRole('form', { name: t('pdfImport.title') });
  await importForm.getByLabel(t('pdfImport.file')).setInputFiles({
    name: 'space-quiz.pdf',
    mimeType: 'application/pdf',
    buffer: await quizPdf([
      locale === 'zh' ? 'Space quiz' : title,
      ...tour.words.quizQuestions.map((question, i) => `${String(i + 1)}. ${question}`),
    ]),
  });
  await importForm.getByRole('button', { name: t('pdfImport.submit') }).click();
  await expect(page.getByRole('note')).toHaveText(t('questions.imported'), worker);
  await take(tour, 'pdfImport');
  await page
    .getByRole('form', { name: t('questions.title') })
    .getByRole('button', { name: t('questions.save') })
    .click();
  await expect(page).toHaveURL(/\/questions\?saved=1$/u);

  await page.goto(`${tour.sampleClass}/student-links`);
  await page.getByRole('button', { name: t('studentLinks.issue') }).click();
  const issued = page.getByRole('region', { name: t('studentLinks.issuedTitle') });
  await expect(issued).toBeVisible();
  await take(tour, 'studentLinks', { focus: issued });
  for (const name of [
    `${t('sample.student2')} T.`,
    `${t('sample.student5')} D.`,
    `${t('sample.student3')} K.`,
  ]) {
    const link = issuedLink(issued, name);
    tour.links.set(name, (await link.getAttribute('href')) ?? '');
  }
  const mayaUrl = tour.links.get(`${t('sample.student2')} T.`) ?? '';

  const phone = await windowFor(browser, locale, 'phone');
  const student = await phone.newPage();
  await student.goto(mayaUrl);
  await student.getByRole('link', { name: t('sample.onlineQuiz') }).click();
  await student.getByRole('radio', { name: '1/4', exact: true }).check();
  await take(tour, 'studentAnswer', { page: student });
  await phone.close();

  await page.goto(`/${locale}/app`);
  await page
    .getByRole('region', { name: t('commandCenter.toGrade') })
    .getByRole('link', { name: t('sample.onlineQuiz') })
    .click();
  await page.getByRole('link', { name: t('questions.submissions') }).click();
  await expect(page.getByTestId('submission-R.')).toContainText(t('grading.status_ai_graded'));
  await scrollTo(page, '[data-testid="submission-R."]');
  await take(tour, 'aiGrading', { focus: page.getByTestId('submission-R.') });
  await page
    .getByTestId('submission-R.')
    .getByRole('button', { name: t('grading.confirm') })
    .click();
  await expect(page.getByTestId('submission-R.')).toContainText(
    t('grading.confirmed', { score: 9, max: 10 }),
  );
}

async function gradebook(tour: Tour) {
  const { page } = tour;
  await page.goto(`${tour.sampleClass}/gradebook`);
  await take(tour, 'gradebook');
  await page.goto(`${tour.sampleClass}/report-cards`);
  await take(tour, 'reportCards');
}

async function games(tour: Tour) {
  const { page, t, browser, locale } = tour;
  await page.goto(`/${locale}/app/games`);
  await page
    .getByRole('link', { name: t('sample.gameTitle') })
    .first()
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('sample.gameTitle'));
  const gamePath = new URL(page.url()).pathname;
  await take(tour, 'gameBuilder');

  // The game is set as homework for the class, due in a week.
  const homework = page.getByRole('region', { name: t('homework.title'), exact: true });
  const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await homework.getByLabel(t('homework.dueDate')).fill(dueDate);
  await homework.getByRole('button', { name: t('homework.assign') }).click();
  await expect(homework.getByRole('status')).toHaveText(t('homework.assigned'));

  const ask = page.getByRole('region', { name: t('games.explainTitle') });
  await ask.getByRole('button', { name: t('games.explainButton') }).click();
  await expect(page.getByText(t('games.explainReview'))).toBeVisible(worker);
  // Show the first card's AI-written explanation, not just the top of the form.
  await page
    .getByLabel(t('games.builderExplanation'))
    .first()
    .evaluate((field) => {
      field.scrollIntoView({ block: 'center' });
    });
  await take(tour, 'aiExplanations', {
    focus: page.getByLabel(t('games.builderExplanation')).first(),
  });
  await page
    .getByRole('form', { name: t('games.save') })
    .getByRole('button', { name: t('games.save') })
    .click();
  await expect(page.getByText(t('games.saved'))).toBeVisible();

  // A student plays the game from their link and misses one question.
  const samUrl = tour.links.get(`${t('sample.student5')} D.`) ?? '';
  const phone = await windowFor(browser, locale, 'phone');
  const student = await phone.newPage();
  await student.goto(samUrl);
  // The game is their homework now: it opens from the Homework list.
  await student
    .getByRole('list', { name: t('homework.yourHomework') })
    .getByRole('link', { name: t('sample.gameTitle') })
    .click();
  for (let n = 1; n <= 5; n += 1) {
    await expect(student.getByText(t('gamePlay.progress', { n, total: 5 }))).toBeVisible();
    await student
      .locator('.game-question .button-row button')
      .nth(n % 2)
      .click();
  }
  await expect(student.getByRole('region', { name: t('gamePlay.reviewTitle') })).toBeVisible();
  await scrollTo(student, `section:has(h2:text-is("${t('gamePlay.reviewTitle')}"))`);
  await take(tour, 'gameReview', { page: student });

  // Practise only the missed questions: a calm round that never counts.
  const practise = t('gamePlay.practiseMissed', { count: 99 }).split('99')[0] ?? '';
  await student.getByRole('button', { name: practise }).click();
  await expect(student.getByText(t('gamePlay.practiceNote'))).toBeVisible();
  await take(tour, 'practiseMistakes', { page: student });
  await phone.close();

  // The homework's progress: who is done, who has not started, the most missed questions.
  await page.goto(gamePath);
  await page
    .getByRole('region', { name: t('homework.title'), exact: true })
    .getByRole('link', { name: t('homework.seeProgress') })
    .click();
  await expect(page.getByRole('table', { name: t('homework.students') })).toBeVisible();
  await take(tour, 'homework');

  // A new card turned into a slider question: the class answers with a number.
  await page.goto(`/${locale}/app/games`);
  await openFold(page, t('games.byHand'));
  const form = page.getByRole('form', { name: t('games.newGame') });
  await form.getByLabel(t('games.mode')).selectOption('quiz');
  const card = form.getByRole('group', { name: t('games.builderLegend_questions', { number: 1 }) });
  await card.getByLabel(t('games.builderQuestion'), { exact: true }).fill('1/2 + 1/4 = ?');
  await card.getByLabel(t('games.builderType')).selectOption('slider');
  for (const [label, value] of [
    ['games.builderSliderMin', '0'],
    ['games.builderSliderMax', '1'],
    ['games.builderSliderStep', '0.05'],
    ['games.builderSliderAnswer', '0.75'],
    ['games.builderSliderMargin', '0.1'],
  ] as const) {
    await card.getByLabel(t(label)).fill(value);
  }
  await take(tour, 'questionTypes', { focus: card });

  // Sort into groups: fractions less or more than one half (numbers read the same everywhere).
  await page.goto(`/${locale}/app/games`);
  await openFold(page, t('games.byHand'));
  const sortForm = page.getByRole('form', { name: t('games.newGame') });
  await sortForm.getByLabel(t('games.mode')).selectOption('drag_drop');
  const sorted = [
    [t('sample.sortLess'), ['1/4', '1/8', '1/3']],
    [t('sample.sortMore'), ['3/4', '5/8', '2/3']],
  ] as const;
  for (const [index, [name, members]] of sorted.entries()) {
    const group = sortForm.getByRole('group', {
      name: t('games.builderLegend_groups', { number: index + 1 }),
    });
    if ((await group.count()) === 0) {
      await sortForm.getByRole('button', { name: t('games.builderAdd_groups') }).click();
    }
    await group.getByLabel(t('games.builderGroupName')).fill(name);
    for (const [place, member] of members.entries()) {
      const field = group.getByLabel(t('games.builderMember', { member: place + 1 }));
      if ((await field.count()) === 0) {
        await group.getByRole('button', { name: t('games.builderAddMember') }).click();
      }
      await field.fill(member);
    }
  }
  const firstGroup = sortForm.getByRole('group', {
    name: t('games.builderLegend_groups', { number: 1 }),
  });
  await reveal(firstGroup);
  await take(tour, 'sortGroups', { focus: firstGroup });

  await page.goto(`${tour.sampleClass}/standards`);
  await take(tour, 'coverage');

  await page.goto(`${tour.sampleClass}/curriculum-map`);
  const mapForm = page.getByRole('form', { name: t('standards.mapChoose') });
  await mapForm.getByLabel(t('standards.subject'), { exact: true }).selectOption('math');
  await mapForm.getByLabel(t('standards.grade'), { exact: true }).selectOption('3');
  await mapForm.getByRole('button', { name: t('standards.mapOpenButton') }).click();
  for (const place of [0, 1]) {
    const standard = page.getByTestId('map-row').nth(place);
    await standard.getByRole('button').click();
    await expect(standard.locator('.map-taught.is-done')).toBeVisible();
  }
  // The school's schedule: the standards spread over the next eight months.
  await page.goto(
    `/${tour.locale}/app/school/curriculum-map/schedule?list=common_core&subject=math&grade=3`,
  );
  const month = (from: number) => String(((new Date().getUTCMonth() + from + 12) % 12) + 1);
  const schedule = page.getByRole('form', { name: t('standards.scheduleTitle') });
  await schedule
    .getByLabel(t('standards.scheduleFirstMonth'), { exact: true })
    .selectOption(month(-3));
  const boxes = schedule.locator('select[name^="month:"]');
  const count = await boxes.count();
  for (let place = 0; place < count; place += 1) {
    await boxes.nth(place).selectOption(month(place % 8));
  }
  await schedule.getByRole('button', { name: t('standards.scheduleSave') }).click();
  await expect(page).toHaveURL(/saved=1$/u);
  await presentationStandards(tour);
  await page.goto(`${tour.sampleClass}/curriculum-map?show=started`);
  await take(tour, 'curriculumMap', {
    focus: page.locator('main .map-planned').first().locator('..'),
  });
}

/** A presentation's class and two standards, chosen from the list; they count on the map. */
async function presentationStandards(tour: Tour) {
  const { page, t, locale } = tour;
  const className = t('sample.className');
  await page.goto(`/${locale}/app/presentations`);
  const create = page.getByRole('form', { name: t('presentations.newBlank') });
  await create.getByLabel(t('presentations.name')).fill(t('sample.planUnit'));
  await create.getByRole('button', { name: t('presentations.create') }).click();
  await openFold(page, t('presentations.standardsNone'));
  const form = page.getByRole('form', { name: t('presentations.standardsForm') });
  await form.getByLabel(className, { exact: true }).check();
  await form.getByLabel(t('planner.standardsList')).selectOption('cc');
  await form.getByLabel(t('planner.listSubject')).selectOption('math');
  await form.getByLabel(t('planner.listGrade'), { exact: true }).selectOption('3');
  await form.getByRole('button', { name: t('planner.prChoose') }).click();
  const codes = page.getByRole('dialog').getByRole('checkbox');
  for (const place of [0, 2]) await codes.nth(place).check();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: t('planner.prAdd') })
    .click();
  await form.getByRole('button', { name: t('presentations.standardsSave') }).click();
  await expect(form.getByRole('link', { name: className, exact: true })).toBeVisible();
  await take(tour, 'presentationStandards', { focus: form });
}

/** The supports a sample student's teacher ticks, which then follow them into the live game. */
async function supportInGames(tour: Tour, firstName: string) {
  const { page, t } = tour;
  await page.goto(tour.sampleClass);
  await page.getByRole('row').filter({ hasText: firstName }).getByRole('link').first().click();
  const supports = page.getByRole('form', { name: t('skills.supportsTitle') });
  for (const name of ['easy_font', 'read_aloud', 'calculator', 'extra_time'] as const) {
    await supports
      .getByRole('checkbox', { name: t(`skills.support_${name}`), exact: true })
      .check();
  }
  await supports.getByRole('button', { name: t('skills.supportsSave') }).click();
  await expect(
    page.getByRole('status').filter({ hasText: t('skills.supportsSaved') }),
  ).toBeVisible();
}

async function live(tour: Tour) {
  const { page, t, browser, locale } = tour;
  await supportInGames(tour, t('sample.student2'));
  await page.goto(`/${locale}/app/live`);
  const form = page.getByRole('form', { name: t('live.startTitle') });
  await form.getByLabel(t('live.kind_live')).check();
  await form.getByLabel(t('live.teams')).selectOption('2');
  await form.getByRole('button', { name: t('live.start') }).click();
  const pin = (await page.getByTestId('live-pin').textContent())?.trim() ?? '';

  const phones = [];
  const keys = [
    'sample.student1',
    'sample.student2',
    'sample.student3',
    'sample.student4',
  ] as const;
  for (const name of keys.map((key) => t(key))) {
    const phone = await windowFor(browser, locale, 'phone');
    const student = await phone.newPage();
    await student.goto(`/${locale}/play`);
    await student.getByLabel(t('play.pin')).fill(pin);
    await student.getByRole('button', { name: t('play.join') }).click();
    await student.getByRole('button', { name, exact: true }).click();
    phones.push({ phone, student });
  }
  await expect(page.getByRole('status')).toHaveText(t('live.players', { count: 4 }));
  await take(tour, 'liveLobby', { focus: page.getByTestId('live-pin') });

  await page.getByRole('button', { name: t('live.startGame') }).click();
  const [first, ...others] = phones;
  if (first === undefined) throw new Error('no players');
  await expect(first.student.locator('.answer-grid button').first()).toBeVisible();
  await take(tour, 'livePlayer', { page: first.student });
  const supported = others[0]?.student;
  if (supported === undefined) throw new Error('no supported player');
  await take(tour, 'liveSupports', {
    page: supported,
    focus: supported.getByRole('button', { name: t('learning.listen') }),
  });
  // Three students pick the right answer (every sample question's is 1/2, 4 or 3/8); one doesn't.
  for (const [index, { student }] of [first, ...others].entries()) {
    // The label is "Answer 1: 1/2"; Chinese writes the colon full-width ("答案 1：1/2").
    const name = index < 3 ? /[:：]\s*(?:1\/2|4|3\/8)$/u : /[:：]\s*(?!(?:1\/2|4|3\/8)$)[^:：]+$/u;
    await student.locator('.answer-grid').getByRole('button', { name }).first().click();
  }
  await expect(page.locator('.reveal-explanation')).toBeVisible(worker);
  await take(tour, 'liveReveal', { focus: page.locator('.reveal-explanation') });
  await take(tour, 'liveTeams', { focus: page.locator('.team-board') });
  for (const { phone } of phones) await phone.close();
}

async function learning(tour: Tour) {
  const { page, t, browser, locale } = tour;
  await page.goto(`/${locale}/app/learning`);
  const form = page.getByRole('form', { name: t('learning.draftTitle') });
  await form
    .getByLabel(t('learning.student'), { exact: true })
    .selectOption({ label: `${t('sample.student3')} K.` });
  await form.getByLabel(t('learning.topic')).fill(t('sample.skill3'));
  await form.getByLabel(t('learning.lessonCount')).fill('3');
  await form.getByRole('button', { name: t('learning.draft') }).click();
  const drafts = page.getByRole('list', { name: t('learning.toReview') });
  await drafts.getByRole('link').first().click(worker);
  // The draft opens on its own page, at the top: wait for it, or the list is caught mid-scroll.
  await expect(page.getByRole('form', { name: t('learning.edit') })).toBeVisible();
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await take(tour, 'learningPath');
  await page.getByRole('button', { name: t('learning.assign') }).click();
  await expect(page.getByText(t('learning.status_assigned'), { exact: true })).toBeVisible();

  const leoUrl = tour.links.get(`${t('sample.student3')} K.`) ?? '';
  const phone = await windowFor(browser, locale, 'phone');
  const student = await phone.newPage();
  await student.goto(leoUrl);
  await student.locator('a[href*="/learn/"]').first().click();
  await student.locator('a[href*="/learn/"]').first().click();
  await take(tour, 'studentLesson', { page: student });
  await phone.close();

  await page.goto(`/${locale}/app`);
  await page
    .getByRole('list', { name: t('commandCenter.atRisk') })
    .getByRole('link')
    .first()
    .click();
  await studentTab(page, locale, 'skills.tabNotes');
  await page.getByRole('button', { name: t('student360.generate') }).click();
  await expect(
    page
      .getByRole('list', { name: t('student360.insight') })
      .getByRole('listitem')
      .first(),
  ).toBeVisible(worker);
  await take(tour, 'insights', {
    focus: page.getByRole('list', { name: t('student360.insight') }),
  });
  await studyHelper(tour);
  await project(tour);
}

/** Emma Chen's family and emergency contact (made up), then the class's printable pickup list. */
async function keepContacts(tour: Tour) {
  const { page, t, locale } = tour;
  await page.goto(tour.importedClass);
  await page.getByRole('link', { name: 'Chen', exact: true }).click();
  await studentTab(page, locale, 'skills.tabWork');
  const form = page.getByRole('form', { name: t('contacts.heading') });
  const field = (name: string) => form.locator(`[name="${name}"]`);
  await field('guardians.0.name').fill('Lin Chen');
  await field('guardians.0.relationship').selectOption('mother');
  await field('guardians.0.cellPhone').fill('787-555-0142');
  await field('guardians.1.name').fill('David Chen');
  await field('guardians.1.relationship').selectOption('father');
  await field('guardians.1.email').fill('chen.family@example.com');
  await field('emergency.0.name').fill('Mei Wong');
  await field('emergency.0.relationship').selectOption('grandparent');
  await field('emergency.0.phone').fill('787-555-0177');
  await form.getByRole('button', { name: t('contacts.save') }).click();
  await expect(page.getByRole('status').filter({ hasText: t('contacts.saved') })).toBeVisible();
  await page.goto(`${tour.importedClass}/pickup-list`);
  await take(tour, 'pickupList', { focus: page.getByTestId('pickup-list') });
}

/** The made-up school's crest, so the family portal and the application show a school logo. */
async function uploadLogo(tour: Tour) {
  const { page, t, browser, locale } = tour;
  await page.goto(`/${locale}/app/settings`);
  await page.getByLabel(t('settings.logoFile')).setInputFiles({
    name: 'riverside.png',
    mimeType: 'image/png',
    buffer: await riversideCrest(browser),
  });
  await page.getByRole('button', { name: t('settings.uploadLogo') }).click();
  await expect(page.getByRole('status')).toHaveText(t('settings.logoSaved'));
}

async function families(tour: Tour) {
  const { page, t, browser, locale, words } = tour;
  await uploadLogo(tour);
  await postAnnouncement(page, locale, { title: words.newsTitle, body: words.newsBody });
  await scrollTo(page, '#announcements-heading');
  await take(tour, 'announcements', { focus: page.getByTestId('announcement').first() });
  await addSchoolDay(page, locale, {
    kind: 'no_school',
    title: words.noSchoolDay,
    date: daysFromToday(10),
  });
  await addSchoolDay(page, locale, {
    kind: 'event',
    title: words.familyEvent,
    date: daysFromToday(17),
  });
  await scrollTo(page, '#events-heading');
  await take(tour, 'schoolCalendar', {
    focus: page.getByRole('list', { name: t('schoolNews.upcoming') }),
  });

  await fillLunchWeek(page, locale, lunchWeek(t));
  await scrollTo(page, '#lunch-week-heading');
  await take(tour, 'lunchMenu', { focus: page.getByRole('form', { name: t('lunchMenu.save') }) });

  await postDocument(page, locale, {
    title: tour.words.slipTitle,
    audience: t('sample.className'),
    mustReturn: true,
  });

  await askFamilies(page, locale, {
    title: words.consentTitle,
    details: words.consentDetails,
    audience: t('sample.className'),
    kind: 'data_consent',
  });

  await keepContacts(tour);
  await page.goto(`${tour.sampleClass}/portal-links`);
  await page
    .getByRole('button', { name: t('portalLinks.showLink') })
    .first()
    .click();
  const url = (await page.getByTestId('portal-link').first().getAttribute('href')) ?? '';
  const phone = await windowFor(browser, locale, 'phone');
  const parent = await phone.newPage();
  await parent.goto(url);
  await expect(parent.getByRole('table', { name: t('family.grades') })).toBeVisible();
  const grades = parent.getByRole('table', { name: t('family.grades') });
  await grades.evaluate((el) => {
    el.scrollIntoView({ block: 'center' });
  });
  await take(tour, 'parentPortal', { page: parent, focus: grades });
  await sendBack(parent, locale, tour.words.slipTitle);
  await page.goto(`/${locale}/app/documents`);
  await page
    .getByRole('link', { name: t('documents.checkReturnsLabel', { title: tour.words.slipTitle }) })
    .click();
  await take(tour, 'familyForms', { focus: page.getByRole('table') });
  await answerRequest(parent, locale, {
    title: words.consentTitle,
    name: words.parentName,
    approve: true,
  });
  await page.goto(`/${locale}/app/consent`);
  await page
    .getByRole('link', { name: t('consent.openLabel', { title: words.consentTitle }) })
    .click();
  await expect(page.getByTestId('consent-row').first()).toBeVisible();
  await scrollTo(page, '[data-testid="consent-counts"]');
  await take(tour, 'familyConsent', { focus: page.getByRole('table') });
  await page.goto(`${tour.sampleClass}/report-cards`);
  const send = page.getByRole('form', { name: t('progress.heading') });
  await send.getByLabel(t('progress.title')).fill(words.progressTitle);
  await send.getByRole('button', { name: t('progress.send') }).click();
  await expect(send.getByRole('status')).toBeVisible();
  await parent.reload();
  const sign = parent.getByRole('form', {
    name: t('progress.signLabel', { title: words.progressTitle }),
  });
  await sign.getByLabel(t('progress.signedName')).fill(words.parentName);
  await sign.getByRole('button', { name: t('progress.sign') }).click();
  await expect(parent.getByTestId('family-progress-signed')).toBeVisible();
  await page
    .getByRole('link', { name: t('progress.openLabel', { title: words.progressTitle }) })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(words.progressTitle);
  await take(tour, 'progressReports', { focus: page.getByRole('table') });
  await writeToTeacher(parent, locale, tour.words.familyQuestion);
  await page.goto(`/${locale}/app/messages`);
  await page.getByTestId('conversation').first().getByRole('link').click();
  await replyToFamily(page, locale, tour.words.teacherReply);
  await take(tour, 'familyMessages', { focus: page.locator('.message-thread') });
  await phone.close();
  await familyCards(tour);
}

async function substitutes(tour: Tour) {
  const { page, t } = tour;
  await page.goto(`${tour.importedClass}/sub-packet`);
  const notes = page.getByRole('form', { name: t('subPacket.subNotes') });
  await notes.getByLabel(t('subPacket.nurseExt')).fill('Ext. 105');
  await notes.getByLabel(t('subPacket.dailyRoutines')).fill(tour.words.routines);
  await notes.getByRole('button', { name: t('subPacket.save') }).click();
  await page.goto(`${tour.importedClass}/sub-packet/print`);
  await take(tour, 'subPacket');
}

async function connections(tour: Tour) {
  const { page, locale } = tour;
  await page.goto(`/${locale}/app/integrations`);
  await take(tour, 'integrations');
  await page.goto(`/${locale}/app/integrations?group=schoolSystems`);
  await take(tour, 'schoolSystems');
}

/** A family applies from the school's link; the school opens the application and notes it. */
async function applyOnline(tour: Tour) {
  const { page, locale, browser } = tour;
  const link = await openApplications(page, locale);
  const family = await windowFor(browser, locale, 'phone');
  const visitor = await family.newPage();
  await visitor.goto(link);
  await expect(visitor.getByTestId('application-school-logo')).toBeVisible();
  await take(tour, 'applyForm', { page: visitor, focus: visitor.locator('.application-school') });
  await fillApplication(visitor, locale, link, tour.words.applicant);
  await family.close();
  await page.goto(`/${locale}/app/applications`);
  await page.getByTestId('application').first().getByRole('link').click();
  await setApplicationStatus(page, locale, 'in_review', tour.words.applicant.staffNote);
  await scrollTo(page, '#status-heading');
  await take(tour, 'admissions', { focus: page.getByTestId('applicant').first() });
}

async function schools(tour: Tour) {
  const { page, t, locale } = tour;
  await page.goto(`/${locale}/app/school`);
  await take(tour, 'schoolOverview', { focus: page.locator('main table').first() });
  await applyOnline(tour);
  await page.goto(`/${locale}/app/admin`);
  await take(tour, 'schoolUsers');
  await page.goto(`/${locale}/app/approvals`);
  await take(tour, 'approvals');
  await page.goto(`/${locale}/app/settings`);
  await scrollTo(page, 'section[aria-labelledby="export-heading"]');
  await take(tour, 'dataExport');
  await page.goto(`/${locale}/app/settings`);
  await page.getByLabel(t('settings.language')).focus();
  await scrollTo(page, `section:has(h2:text-is("${t('settings.profile')}"))`);
  await take(tour, 'languages');
  await leaders(tour);
}
