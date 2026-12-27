import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { classWithAssignment, importQuestions } from './grading-helpers.ts';
import { makeBold, signUp, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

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

/** What the local stand-in adds to each adapted prompt. */
const tip = 'read it twice';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // Learning-differences support, part 2B gate: the teacher asks for a version of an assignment
  // written for areas of need; checks it beside the original; approves it for the students the
  // app suggests from their supports. Only those students see it, with no label; the grading page
  // marks them; the approval is logged; deleting the version gives them the original again.
  test(`a teacher adapts an assignment for chosen students (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(300_000);
    const title = `Planets ${locale}`;
    const email = await signUp(page, locale, uniqueEmail('versions'));
    const classPath = await classWithAssignment(page, locale, title);
    await importQuestions(page, locale);
    const assignmentPath = new URL(page.url()).pathname.replace(/\/questions$/u, '');

    // With 2.0 turned off for the school: no versions section.
    await setPreviewOf(email, false);
    await page.goto(assignmentPath);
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

    // The assignment page explains versions; an area must be chosen.
    await page.goto(assignmentPath);
    const section = page.getByRole('region', { name: t('skills.versionsTitle') });
    await expect(section.getByText(t('skills.versionsIntro'))).toBeVisible();
    await expect(section.getByText(t('skills.versionsNone'))).toBeVisible();
    const request = section.getByRole('form', { name: t('skills.versionsCreate') });
    await request.getByRole('button', { name: t('skills.versionsCreate') }).click();
    await expect(request.getByText(t('skills.versionsPickArea'))).toBeVisible();
    await request.getByRole('checkbox', { name: t('skills.supportArea_reading') }).check();
    expect(await axe(page)).toEqual([]);
    await request.getByRole('button', { name: t('skills.versionsCreate') }).click();

    // The draft beside the original, editable; Ana is suggested, Ben is not.
    await expect(page.getByText(t('skills.versionsDraftNote'))).toBeVisible({ timeout: 30_000 });
    const review = page.getByRole('form', { name: t('skills.versionsReview') });
    const first = review.getByRole('group', { name: t('skills.versionsPrompt', { number: 1 }) });
    await expect(
      first.locator('.version-original').getByText('Which planet is closest to the Sun?'),
    ).toBeVisible();
    const prompt = first.getByRole('textbox', {
      name: t('skills.versionsPrompt', { number: 1 }),
      exact: true,
    });
    await expect(prompt).toContainText(tip);
    await expect(review).not.toContainText('**');
    await expect(
      first.getByRole('textbox', { name: t('skills.versionsChoice', { number: 1, letter: 'A' }) }),
    ).toHaveText('Mercury');
    const who = review.getByRole('group', { name: t('skills.versionsWho') });
    await expect(who.getByRole('checkbox', { name: /Zayas, Ana/u })).toBeChecked();
    await expect(who.getByRole('checkbox', { name: /Acosta, Ben/u })).not.toBeChecked();
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`adapted-review-${locale}.png`),
      fullPage: true,
    });
    await prompt.fill(`Which planet is closest to the Sun? Take your time: ${tip}.`);
    await makeBold(first, prompt, 'planet', t('skills.versionsBold'));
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

    // Ana sees her version under the same title, with no label; Ben sees the original.
    const { ana: anaLink, ben: benLink } = await links(page, locale, classPath);
    const ana = await (await browser.newContext()).newPage();
    await ana.goto(anaLink);
    await ana.getByRole('link', { name: title }).click();
    await expect(ana.getByText(/Take your time/u)).toBeVisible();
    await expect(ana.getByText('planet', { exact: true })).toBeVisible();
    await expect(ana.locator('.question-list')).not.toContainText('**');
    await expect(ana.getByText(t('skills.versionsMarker'))).toHaveCount(0);
    await ana.getByRole('radio', { name: 'Mercury' }).check();
    await ana.context().close();
    const ben = await (await browser.newContext()).newPage();
    await ben.goto(benLink);
    await ben.getByRole('link', { name: title }).click();
    await expect(ben.getByText('Which planet is closest to the Sun?')).toBeVisible();
    await expect(ben.getByText(/Take your time/u)).toHaveCount(0);
    await ben.context().close();

    // The grading page marks Ana's work as from an adapted version.
    await page.goto(`${assignmentPath}/submissions`);
    await expect(
      page.getByTestId('submission-Zayas').getByText(t('skills.versionsMarker')),
    ).toBeVisible();
    await expect(
      page.getByTestId('submission-Acosta').getByText(t('skills.versionsMarker')),
    ).toHaveCount(0);

    // The approval is in the Approvals log.
    await page.goto(`/${locale}/app/approvals`);
    await expect(
      page.getByRole('cell', {
        name: new RegExp(t('activity.action_ai_assignment_version_approved'), 'u'),
      }),
    ).toBeVisible();

    // Deleting the version gives Ana the original again.
    await page.goto(assignmentPath);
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
