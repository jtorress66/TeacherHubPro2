import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { joinSchoolOf, makeSchoolAdmin } from './database.ts';
import {
  appPath,
  classWithStudents,
  continueHere,
  password,
  signUp,
  skipTour,
  uniqueEmail,
  openFold,
} from './helpers.ts';

const appUrl = 'http://localhost:3100';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** A page in a browser of its own (its own cookies), with the welcome tour already seen. */
async function freshPage(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await skipTour(page);
  return page;
}

/**
 * A school admin opens School systems, sees the values for IT, and registers the pretend course
 * system with the values it shows. Returns the course system's client ID.
 */
async function registerTestLms(page: Page, browser: Browser, locale: Locale): Promise<string> {
  const t = createTranslator(locale);
  const lms = await freshPage(browser);
  await lms.goto(`/${locale}/test-lms`);
  const shown = async (label: string) => (await lms.getByTestId(label).textContent()) ?? '';
  const clientId = await shown('Client ID');
  expect(clientId).toMatch(/^test-client-/u);

  await page.goto(`/${locale}/app/admin`);
  await page.getByRole('link', { name: t('lti.adminLink') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('lti.title'));
  const value = (label: string) => page.getByRole('textbox', { name: label, exact: true });
  await expect(value(t('lti.loginUrl'))).toHaveValue(`${appUrl}/api/lti/login`);
  await expect(value(t('lti.launchUrl'))).toHaveValue(`${appUrl}/api/lti/launch`);
  await expect(value(t('lti.jwksUrl'))).toHaveValue(`${appUrl}/api/lti/jwks`);
  await expect(value(t('lti.domain'))).toHaveValue('localhost:3100');
  await expect(page.getByText(t('lti.none'))).toBeVisible();
  expect(await axe(page)).toEqual([]);

  const form = page.getByRole('form', { name: t('lti.addTitle') });
  const fill = async (label: string, text: string) => {
    await form.getByLabel(label, { exact: true }).fill(text);
  };
  await fill(t('lti.name'), `Test LMS ${clientId}`);
  await fill(t('lti.issuer'), await shown('Issuer'));
  await fill(t('lti.clientId'), clientId);
  await fill(t('lti.deploymentIds'), await shown('Deployment ID'));
  await fill(t('lti.authLoginUrl'), await shown('Authorization URL'));
  await fill(t('lti.authTokenUrl'), await shown('Token URL'));
  await fill(t('lti.platformJwksUrl'), await shown('Keyset URL'));
  await form.getByRole('button', { name: t('lti.add') }).click();
  await expect(page.getByRole('status')).toHaveText(t('lti.added'));
  await expect(page.getByText(`Test LMS ${clientId}`, { exact: true })).toBeVisible();
  await lms.context().close();
  return clientId;
}

/**
 * Adds an assignment with one question (so students can open it) to the class; returns its page.
 */
async function readyAssignment(
  page: Page,
  locale: Locale,
  classPath: string,
  title: string,
): Promise<string> {
  const t = createTranslator(locale);
  await page.goto(`${classPath}/gradebook`);
  await page.getByRole('button', { name: t('gradebook.useStandard') }).click();
  await expect(page.getByRole('button', { name: t('gradebook.useStandard') })).toBeHidden();
  const create = page.getByRole('form', { name: t('gradebook.newAssignment') });
  await create.getByLabel(t('gradebook.assignmentTitle')).fill(title);
  await create
    .getByLabel(t('gradebook.category'), { exact: true })
    .selectOption({ label: t('gradebook.standard_test') });
  await create.getByRole('button', { name: t('gradebook.createAssignment') }).click();
  await page.getByRole('link', { name: title, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(title);
  const assignmentPath = new URL(page.url()).pathname;

  await page.goto(`${assignmentPath}/questions`);
  const builder = page.getByRole('form', { name: t('questions.title') });
  await page.getByLabel(t('questions.type')).selectOption('true_false');
  await page.getByRole('button', { name: t('questions.add') }).click();
  await builder.getByLabel(t('questions.prompt'), { exact: true }).fill('The Sun is a star.');
  await builder.getByRole('button', { name: t('questions.save') }).click();
  await expect(builder.getByRole('status')).toHaveText(t('questions.saved'));
  return assignmentPath;
}

/** Clicks a launch button on the pretend course system's page for this client. */
async function launch(page: Page, locale: Locale, query: string, button: string): Promise<void> {
  await page.goto(`/${locale}/test-lms?${query}`);
  await page.getByRole('button', { name: button }).click();
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a school admin registers the course system and its teachers open TeacherHubPro from it (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(150_000);
    const adminEmail = await signUp(page, locale, uniqueEmail('admin'));
    await makeSchoolAdmin(adminEmail);
    const clientId = await registerTestLms(page, browser, locale);

    // A teacher of the same school, with an account of their own.
    const teacher = await freshPage(browser);
    const teacherEmail = await signUp(teacher, locale, uniqueEmail('teacher'));
    await joinSchoolOf(teacherEmail, adminEmail);
    await teacher.context().clearCookies();
    await skipTour(teacher);

    // The first launch asks them to log in once, then to link.
    await launch(teacher, locale, `client=${clientId}`, 'Launch as teacher');
    await expect(teacher).toHaveURL(new RegExp(`/${locale}/lti/link$`));
    await expect(teacher.getByRole('heading', { level: 1 })).toHaveText(t('lti.linkTitle'));
    await expect(teacher.getByText(t('lti.linkLogInFirst'), { exact: false })).toBeVisible();
    await teacher.getByLabel(t('auth.email'), { exact: true }).fill(teacherEmail);
    await teacher.getByLabel(t('auth.password'), { exact: true }).fill(password);
    await teacher.getByRole('button', { name: t('auth.logIn') }).click();
    // Their sign-up session is still active, and its cookie is gone: it counts as another device.
    await continueHere(teacher, locale);
    await expect(teacher).toHaveURL(new RegExp(`/${locale}/lti/link$`));
    await expect(
      teacher.getByText(t('lti.linkSignedInAs', { name: 'Ana López', email: teacherEmail })),
    ).toBeVisible();
    expect(await axe(teacher)).toEqual([]);
    await teacher.getByRole('button', { name: t('lti.linkConfirm') }).click();
    await expect(teacher).toHaveURL(appPath(locale));

    // Their school has set it up.
    await teacher.goto(`/${locale}/app/integrations?group=schoolSystems`);
    await expect(teacher.getByRole('region', { name: 'Canvas', exact: true })).toContainText(
      t('connectedTools.ltiSetUp'),
    );
    await expect(
      teacher.getByRole('region', { name: t('connectedTools.tool.clever.name'), exact: true }),
    ).toContainText(t('connectedTools.onRequest'));

    // A launch from the same browser signs them straight in.
    await launch(teacher, locale, `client=${clientId}`, 'Launch as teacher');
    await expect(teacher).toHaveURL(appPath(locale));

    // From a browser without their cookie, the launch asks first, as any other sign-in does.
    await teacher.context().clearCookies();
    await skipTour(teacher);
    await launch(teacher, locale, `client=${clientId}`, 'Launch as teacher');
    await continueHere(teacher, locale);
    await expect(teacher).toHaveURL(appPath(locale));

    // Students are not served yet.
    const student = await freshPage(browser);
    await launch(student, locale, `client=${clientId}`, 'Launch as student');
    await expect(student).toHaveURL(new RegExp(`/${locale}/lti/student$`));
    await expect(student.getByRole('heading', { level: 1 })).toHaveText(t('lti.studentTitle'));
    expect(await axe(student)).toEqual([]);
  });

  test(`a teacher of another school cannot link to this school’s course system (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    const adminEmail = await signUp(page, locale, uniqueEmail('admin'));
    await makeSchoolAdmin(adminEmail);
    const clientId = await registerTestLms(page, browser, locale);

    // Someone with an account in their own school launches from this school's course system.
    const outsider = await freshPage(browser);
    const outsiderEmail = await signUp(outsider, locale, uniqueEmail('outsider'));
    await launch(outsider, locale, `client=${clientId}&teacher=outsider-1`, 'Launch as teacher');
    await expect(outsider).toHaveURL(new RegExp(`/${locale}/lti/link$`));
    await expect(
      outsider.getByText(t('lti.linkSignedInAs', { name: 'Ana López', email: outsiderEmail })),
    ).toBeVisible();
    await outsider.getByRole('button', { name: t('lti.linkConfirm') }).click();
    await expect(outsider.getByText(t('lti.problem_wrong_school'))).toBeVisible();

    // Nothing was linked: the next launch still asks.
    await launch(outsider, locale, `client=${clientId}&teacher=outsider-1`, 'Launch as teacher');
    await expect(outsider).toHaveURL(new RegExp(`/${locale}/lti/link$`));

    // A course system nobody registered is turned away politely.
    await launch(outsider, locale, 'client=unregistered-client', 'Launch as teacher');
    await expect(outsider).toHaveURL(/\/en\/lti\/problem\?reason=not_set_up$/u);
    await expect(
      outsider.getByText(createTranslator('en')('lti.problem_not_set_up')),
    ).toBeVisible();
  });

  test(`a teacher imports the class list of a course they opened TeacherHubPro from (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(150_000);
    const adminEmail = await signUp(page, locale, uniqueEmail('admin'));
    await makeSchoolAdmin(adminEmail);
    const clientId = await registerTestLms(page, browser, locale);
    await expect(page.getByText(t('lti.toolValuesRosters'))).toBeVisible();

    // The admin teaches too. Before they open TeacherHubPro from a course, there is nothing to import.
    const classPath = await classWithStudents(page, locale);
    await expect(page.getByRole('form', { name: t('lti.importRoster') })).toHaveCount(0);

    // They open TeacherHubPro from the test course once and link their account.
    await launch(page, locale, `client=${clientId}&teacher=roster-teacher`, 'Launch as teacher');
    await expect(page).toHaveURL(new RegExp(`/${locale}/lti/link$`));
    await page.getByRole('button', { name: t('lti.linkConfirm') }).click();
    await expect(page).toHaveURL(appPath(locale));

    // The course's two active learners come in; its teacher, a learner who left and a learner
    // without a name do not.
    await page.goto(classPath);
    await openFold(page, t('classes.addStudents'));
    await expect(page.getByText(t('lti.importHint'))).toBeVisible();
    const roster = page.getByRole('form', { name: t('lti.importRoster') });
    await roster.getByLabel(t('lti.course')).selectOption({ label: 'Test course' });
    await roster.getByRole('button', { name: t('lti.importRoster') }).click();
    await expect(roster.getByRole('status')).toHaveText(
      t('lti.imported', { added: 2, alreadyThere: 0, noName: 1 }),
    );
    const table = page.getByRole('table');
    await expect(table.getByRole('link', { name: 'Rivera', exact: true })).toBeVisible();
    await expect(table.getByRole('link', { name: 'Ortiz', exact: true })).toBeVisible();
    await expect(table.getByRole('link', { name: 'Diaz', exact: true })).toHaveCount(0);
    await expect(table.getByRole('row')).toHaveCount(6);
    expect(await axe(page)).toEqual([]);

    // Importing again adds no one and removes no one.
    await roster.getByRole('button', { name: t('lti.importRoster') }).click();
    await expect(roster.getByRole('status')).toHaveText(
      t('lti.imported', { added: 0, alreadyThere: 2, noName: 1 }),
    );
    await expect(table.getByRole('row')).toHaveCount(6);
  });

  test(`a teacher adds an assignment to their course and opens it from there (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(180_000);
    const adminEmail = await signUp(page, locale, uniqueEmail('admin'));
    await makeSchoolAdmin(adminEmail);
    const clientId = await registerTestLms(page, browser, locale);
    await expect(page.getByText(t('lti.toolValuesDeepLinking'))).toBeVisible();

    // The admin teaches too: a class with an assignment students can open.
    const classPath = await classWithStudents(page, locale);
    const assignmentPath = await readyAssignment(page, locale, classPath, 'Space quiz');

    // "Add content" in the course: they link their account once, then go on to choose.
    const course = `client=${clientId}&teacher=placing-teacher`;
    await launch(page, locale, course, 'Add TeacherHubPro content');
    await expect(page).toHaveURL(new RegExp(`/${locale}/lti/link$`));
    await page.getByRole('button', { name: t('lti.linkConfirm') }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/app/lti/place$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('lti.placeTitle'));
    expect(await axe(page)).toEqual([]);
    const picker = page.getByRole('form', { name: t('lti.placeTitle') });
    await picker.getByRole('button', { name: t('lti.placeSubmit') }).click();
    await expect(picker.getByRole('alert')).toHaveText(t('lti.placeNothingChosen'));
    await picker
      .getByRole('checkbox', {
        name: t('lti.placeAssignmentItem', { title: 'Space quiz', className: 'Historia 6' }),
      })
      .check();
    await picker.getByRole('button', { name: t('lti.placeSubmit') }).click();

    // Back in the course, the assignment is there as a link.
    await expect(page).toHaveURL(new RegExp(`/${locale}/test-lms\\?client=`));
    const placed = page.getByRole('region', { name: 'In this course' });
    await expect(placed.getByText('Space quiz', { exact: true })).toBeVisible();
    const coursePage = page.url();

    // The teacher opening it lands on the assignment's page.
    await placed.getByRole('button', { name: 'Open Space quiz as teacher' }).click();
    await expect(page).toHaveURL(new RegExp(`${assignmentPath}$`));
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Space quiz');

    // The next "Add content" goes straight to the choice.
    await launch(page, locale, course, 'Add TeacherHubPro content');
    await expect(page).toHaveURL(new RegExp(`/${locale}/app/lti/place$`));

    // A student the class list import has not linked is asked to see their teacher.
    const student = await freshPage(browser);
    await student.goto(coursePage);
    await student
      .getByRole('region', { name: 'In this course' })
      .getByRole('button', { name: 'Open Space quiz as student' })
      .click();
    await expect(student).toHaveURL(new RegExp(`/${locale}/lti/ask-teacher$`));
    await expect(student.getByRole('heading', { level: 1 })).toHaveText(t('lti.askTeacherTitle'));
    await expect(student.getByText(t('lti.askTeacherText'))).toBeVisible();
  });

  test(`a student answers a placed assignment from the course and the teacher sends the grade back (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    const adminEmail = await signUp(page, locale, uniqueEmail('admin'));
    await makeSchoolAdmin(adminEmail);
    const clientId = await registerTestLms(page, browser, locale);
    await expect(page.getByText(t('lti.toolValuesGrades'))).toBeVisible();

    // The admin teaches too: a class with an assignment, linked to the test course, whose class
    // list (Ana Rivera and Ben Ortiz) they import.
    const classPath = await classWithStudents(page, locale);
    const assignmentPath = await readyAssignment(page, locale, classPath, 'Space quiz');
    const course = `client=${clientId}&teacher=grading-teacher`;
    await launch(page, locale, course, 'Add TeacherHubPro content');
    await page.getByRole('button', { name: t('lti.linkConfirm') }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/app/lti/place$`));
    const picker = page.getByRole('form', { name: t('lti.placeTitle') });
    await picker
      .getByRole('checkbox', {
        name: t('lti.placeAssignmentItem', { title: 'Space quiz', className: 'Historia 6' }),
      })
      .check();
    await picker.getByRole('button', { name: t('lti.placeSubmit') }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/test-lms\\?client=`));
    const coursePage = page.url();
    await page.goto(classPath);
    await openFold(page, t('classes.addStudents'));
    const roster = page.getByRole('form', { name: t('lti.importRoster') });
    await roster.getByLabel(t('lti.course')).selectOption({ label: 'Test course' });
    await roster.getByRole('button', { name: t('lti.importRoster') }).click();
    await expect(roster.getByRole('status')).toHaveText(
      t('lti.imported', { added: 2, alreadyThere: 0, noName: 1 }),
    );

    // Ana opens it from the course, with no account and no link of her own, and answers.
    const ana = await freshPage(browser);
    await ana.goto(coursePage);
    await ana
      .getByRole('region', { name: 'In this course' })
      .getByRole('button', { name: 'Open Space quiz as student' })
      .click();
    await expect(ana).toHaveURL(new RegExp(`/${locale}/lti/assignments/[^/]+$`));
    await expect(ana.getByRole('heading', { level: 1 })).toHaveText('Space quiz');
    expect(await axe(ana)).toEqual([]);
    await ana.getByRole('radio', { name: t('questions.true') }).check();
    await ana.getByRole('button', { name: t('student.submit') }).click();
    await expect(ana.getByRole('status')).toBeVisible();
    await ana.reload();
    await expect(ana.getByRole('button', { name: t('student.submit') })).toHaveCount(0);
    const cookies = await ana.context().cookies();
    const pass = cookies.find((cookie) => cookie.name.startsWith('thp_lti_pass_'));
    expect(pass?.httpOnly).toBe(true);
    await ana.context().close();

    // Before the teacher confirms it, nothing goes to the course.
    await page.goto(assignmentPath);
    const send = page.getByRole('region', { name: t('lti.sendGradesTitle') });
    await send
      .getByRole('button', { name: t('lti.sendGrades', { course: 'Test course' }) })
      .click();
    await expect(send.getByRole('status')).toContainText(t('lti.gradesSentCount', { count: 0 }), {
      timeout: 30_000,
    });
    await expect(send.getByRole('status')).toContainText(t('lti.gradesNotConfirmed', { count: 2 }));
    await expect(send.getByRole('status')).toContainText(t('lti.gradesNotLinked', { count: 3 }));

    // The teacher confirms Ana's grade, then sends it.
    await page.goto(`${assignmentPath}/submissions`);
    const answers = page.getByTestId('submission-Rivera');
    await answers.getByRole('button', { name: t('grading.confirm') }).click();
    await expect(answers).toContainText(t('grading.status_confirmed'));
    await page.goto(assignmentPath);
    expect(await axe(page)).toEqual([]);
    await send
      .getByRole('button', { name: t('lti.sendGrades', { course: 'Test course' }) })
      .click();
    await expect(send.getByRole('status')).toContainText(
      t('lti.gradesSentTitle', { course: 'Test course' }),
      { timeout: 30_000 },
    );
    await expect(send.getByRole('status')).toContainText(t('lti.gradesSentCount', { count: 1 }));

    // The course's gradebook has her score, under the course system's id for her.
    const gradebook = (await (
      await page.request.get(`/api/test-lms/gradebook?client=${clientId}`)
    ).json()) as {
      lineItems: { label: string; scores: { userId: string; scoreGiven: number }[] }[];
    };
    expect(gradebook.lineItems).toHaveLength(1);
    expect(gradebook.lineItems[0]?.label).toBe('Space quiz');
    expect(gradebook.lineItems[0]?.scores.map((score) => score.userId)).toEqual(['student-1']);
    await page.goto(`/${locale}/test-lms?client=${clientId}`);
    await expect(
      page.getByRole('region', { name: 'Gradebook' }).getByRole('cell', { name: 'student-1' }),
    ).toBeVisible();

    // The send is in the approval log, by the assignment's title.
    await page.goto(`/${locale}/app/approvals`);
    await expect(page.getByRole('table')).toContainText(
      t('approvals.detail', {
        action: t('activity.action_grades_sent_to_course'),
        detail: t('approvals.gradesSent', { count: 1 }),
      }),
    );
  });
}
