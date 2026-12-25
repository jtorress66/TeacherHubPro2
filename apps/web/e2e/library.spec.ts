import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { joinSchoolOf, makeSuperAdmin, setPreviewOf } from './database.ts';
import {
  classWithStudents,
  continueHere,
  logIn,
  signUp,
  skipTour,
  uniqueEmail,
  openFromMenu,
} from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

/** Signs in again, as after moving to another school (which ends the old session). */
async function signInAgain(page: Page, locale: Locale, email: string) {
  await page.context().clearCookies();
  await skipTour(page);
  await logIn(page, locale, email);
  await continueHere(page, locale);
  await expect(page).toHaveURL(new RegExp(`/${locale}/app`));
}

/** Someone new, signed up in their own browser. */
async function newPerson(browser: Browser, locale: Locale, prefix: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const email = await signUp(page, locale, uniqueEmail(prefix));
  return { context, page, email };
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const library = `/${locale}/app/library`;

  /** Searches the library for the words and returns the result cards. */
  async function search(page: Page, words: string) {
    await page.goto(`${library}?q=${encodeURIComponent(words)}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('skills.libraryNav'));
    return page.getByTestId('library-card');
  }

  // 2.0 step 4.1 gate: a teacher shares a rubric with their school (after the check stops a
  // student's name) and a colleague copies it; shared with every teacher, it waits for review and
  // another school can't see it; the super admin approves it, the other school copies it (seeing
  // only "Ana L.") and reports it, and the super admin hides it.
  test(`teachers share, copy, report and review work in the shared library (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    const stamp = String(Date.now() * 1000 + Math.floor(Math.random() * 1000));
    const title = `Lab report ${stamp}`;
    const email = await signUp(page, locale, uniqueEmail('sharer'));
    await setPreviewOf(email, true);
    await classWithStudents(page, locale);

    // A rubric with a student's name in it.
    await openFromMenu(page, locale, t('nav.rubrics'));
    const blank = page.getByRole('form', { name: t('rubrics.startBlank') });
    await blank.getByLabel(t('rubrics.title')).fill(title);
    await blank.getByLabel(t('rubrics.criteria')).fill('2');
    await blank.getByLabel(t('rubrics.levels')).fill('3');
    await blank.getByRole('button', { name: t('rubrics.create') }).click();
    const editor = page.getByRole('form', { name: t('rubrics.editor') });
    await editor.getByLabel(t('rubrics.criterionLabel', { n: 1 }), { exact: true }).fill('Method');
    const cell = editor.getByLabel(
      t('rubrics.cell', { criterion: 'Method', level: t('rubrics.levelName', { points: 3 }) }),
    );
    await cell.fill('Like Zayas, every step is clear');
    await editor.getByRole('button', { name: t('rubrics.save') }).click();
    await expect(editor.getByRole('status')).toHaveText(t('rubrics.saved'));
    const rubricPage = page.url();

    // The share form names what to remove, and sharing is refused until it is gone.
    await page.getByRole('link', { name: t('skills.libraryShareButton') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('skills.libraryShareTitle'));
    await expect(page.getByTestId('library-findings').first()).toContainText(
      t('skills.libraryFinding_student_name', { text: 'Zayas' }),
    );
    const shareForm = page.locator('.library-share-form');
    await shareForm.getByLabel(t('skills.libraryShareConfirm')).check();
    await shareForm.getByRole('button', { name: t('skills.libraryShareSubmit') }).click();
    await expect(shareForm.getByTestId('library-findings')).toBeVisible();
    await expect(page).toHaveURL(/\/library\/share\?/);

    await page.goto(rubricPage);
    await cell.fill('Every step is clear');
    await editor.getByRole('button', { name: t('rubrics.save') }).click();
    await expect(editor.getByRole('status')).toHaveText(t('rubrics.saved'));
    await page.getByRole('link', { name: t('skills.libraryShareButton') }).click();
    await expect(page.getByTestId('library-findings')).toHaveCount(0);
    expect(await axe(page)).toEqual([]);

    // The teacher must confirm the work is theirs and has no student information.
    await shareForm.getByLabel(t('skills.libraryShareSummary')).fill('For science labs.');
    await shareForm.getByRole('button', { name: t('skills.libraryShareSubmit') }).click();
    await expect(shareForm.getByText(t('skills.libraryConfirmNeeded'))).toBeVisible();
    await shareForm.getByLabel(t('skills.libraryShareConfirm')).check();
    await shareForm.getByRole('button', { name: t('skills.libraryShareSubmit') }).click();
    await expect(page.getByRole('status').first()).toHaveText(t('skills.libraryDone_shared'));
    const mine = page.getByTestId('library-mine-row').filter({ hasText: title });
    await expect(mine).toContainText(t('skills.libraryStatus_shared'));

    // A colleague finds it with their full-name author line and makes a copy.
    const colleague = await newPerson(browser, locale, 'colleague');
    await joinSchoolOf(colleague.email, email);
    await signInAgain(colleague.page, locale, colleague.email);
    const cards = await search(colleague.page, stamp);
    await expect(cards).toHaveCount(1);
    await expect(cards).toContainText(t('skills.libraryBy', { name: 'Ana López' }));
    expect(await axe(colleague.page)).toEqual([]);
    await cards.getByRole('link', { name: title }).click();
    await expect(colleague.page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(colleague.page.locator('.library-preview')).toContainText('Every step is clear');
    expect(await axe(colleague.page)).toEqual([]);
    await colleague.page.getByRole('button', { name: t('skills.libraryCopy') }).click();
    await expect(colleague.page).toHaveURL(/\/app\/rubrics\/[^/]+$/);
    await expect(colleague.page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(await search(colleague.page, stamp)).toContainText(
      t('skills.libraryCopies', { count: '1' }),
    );

    // Shared with every teacher, it waits for review; another school can't see it yet.
    await page.goto(rubricPage);
    await page.getByRole('link', { name: t('skills.libraryShareButton') }).click();
    await expect(
      page.getByText(
        t('skills.libraryAlreadyShared', {
          audience: t('skills.libraryAudience_school'),
        }),
      ),
    ).toBeVisible();
    await shareForm.getByLabel(t('skills.libraryAudience_network')).check();
    await shareForm.getByLabel(t('skills.libraryShareConfirm')).check();
    await shareForm.getByRole('button', { name: t('skills.libraryShareSubmit') }).click();
    await expect(page.getByRole('status').first()).toHaveText(t('skills.libraryDone_pending'));
    await expect(mine).toContainText(t('skills.libraryStatus_pending'));

    const stranger = await newPerson(browser, locale, 'stranger');
    await setPreviewOf(stranger.email, true);
    await expect(await search(stranger.page, stamp)).toHaveCount(0);

    // The super admin approves it.
    const admin = await newPerson(browser, locale, 'libadmin');
    await makeSuperAdmin(admin.email);
    await admin.page.goto(`/${locale}/app/super-admin/library`);
    const pending = admin.page
      .getByTestId('library-admin-pending')
      .locator('li.library-admin-row', { hasText: title });
    await expect(pending).toContainText(t('skills.libraryBy', { name: 'Ana López' }));
    expect(await axe(admin.page)).toEqual([]);
    await pending.getByRole('button', { name: t('skills.libraryAdminApprove') }).click();
    await expect(admin.page.getByRole('status').first()).toHaveText(
      t('skills.libraryAdminDone_approve'),
    );

    // Another school sees it with a first name and last initial, copies and reports it.
    const found = await search(stranger.page, stamp);
    await expect(found).toHaveCount(1);
    await expect(found).toContainText(t('skills.libraryBy', { name: 'Ana L.' }));
    await expect(found).not.toContainText('López');
    await found.getByRole('link', { name: title }).click();
    await stranger.page.getByRole('button', { name: t('skills.libraryCopy') }).click();
    await expect(stranger.page.getByRole('heading', { level: 1 })).toHaveText(title);
    await (await search(stranger.page, stamp)).getByRole('link', { name: title }).click();
    await stranger.page.getByText(t('skills.libraryReportTitle')).click();
    await stranger.page.getByLabel(t('skills.libraryReportReason')).selectOption('copied_work');
    await stranger.page.getByRole('button', { name: t('skills.libraryReportSubmit') }).click();
    await expect(stranger.page.getByRole('status').first()).toHaveText(
      t('skills.libraryDone_reported'),
    );
    await expect(stranger.page.getByText(t('skills.libraryReported'))).toBeVisible();

    // The super admin hides it with a reason the author sees; it leaves the library.
    await admin.page.goto(`/${locale}/app/super-admin/library`);
    const report = admin.page
      .getByTestId('library-admin-reports')
      .locator('li.library-admin-report', { hasText: title });
    await expect(report).toContainText(t('skills.libraryReportReason_copied_work'));
    await report.getByLabel(t('skills.libraryAdminHideNote')).fill('Not original work.');
    await report.getByRole('button', { name: t('skills.libraryAdminHide') }).click();
    await expect(admin.page.getByRole('status').first()).toHaveText(
      t('skills.libraryAdminDone_hide'),
    );
    await expect(await search(stranger.page, stamp)).toHaveCount(0);
    await page.goto(`${library}?tab=mine`);
    await expect(mine).toContainText(t('skills.libraryStatus_hidden'));
    await expect(mine).toContainText(t('skills.libraryReviewNote', { note: 'Not original work.' }));

    // The copies stay with the teachers who made them.
    await colleague.page.goto(`/${locale}/app/rubrics`);
    await expect(colleague.page.getByRole('link', { name: title })).toBeVisible();
    for (const person of [colleague, stranger, admin]) await person.context.close();
  });

  test(`a school with 2.0 turned off has no shared library (${locale})`, async ({ page }) => {
    await setPreviewOf(await signUp(page, locale, uniqueEmail('nolibrary')), false);
    await page.reload();
    await expect(
      page.getByRole('link', { name: t('skills.libraryNav'), includeHidden: true }),
    ).toHaveCount(0);
    const response = await page.goto(library);
    expect(response?.status()).toBe(404);
  });
}
