import { randomUUID } from 'node:crypto';
import { expect, type Locator, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';

export const password = 'correct horse battery staple';

/** A fresh address per test, so tests never collide in the shared database. */
export const uniqueEmail = (prefix = 'teacher') =>
  `${prefix}+${randomUUID().slice(0, 8)}@school.edu`;

export const appPath = (locale: Locale) => new RegExp(`/${locale}/app$`);

/** A school name no other test has used. */
export const uniqueSchoolName = (prefix = 'Escuela') => `${prefix} ${randomUUID().slice(0, 8)}`;

/** The screen every new account sees first: names the school, then the app opens. */
export async function nameSchool(
  page: Page,
  locale: Locale,
  name = uniqueSchoolName(),
): Promise<string> {
  const t = createTranslator(locale);
  await expect(page).toHaveURL(new RegExp(`/${locale}/name-school$`));
  const form = page.getByRole('form', { name: t('nameSchool.title') });
  await form.getByLabel(t('nameSchool.name')).fill(name);
  await form.getByRole('button', { name: t('nameSchool.save') }).click();
  await expect(page).toHaveURL(appPath(locale));
  return name;
}

/** Marks the welcome tour as seen, so its dialog does not cover the page in other tests. */
export async function skipTour(page: Page): Promise<void> {
  await page
    .context()
    .addCookies([{ name: 'thp_tour_seen', value: '1', domain: 'localhost', path: '/' }]);
}

/** The newest link of a kind (such as `confirm-email`) emailed to an address, from the development mailbox. */
export async function emailedLink(
  page: Page,
  locale: Locale,
  email: string,
  path: 'confirm-email' | 'set-password',
): Promise<string> {
  await page.goto(`/${locale}/dev/mail`);
  const mails = page.getByRole('article').filter({ hasText: `To ${email} ` });
  for (const mail of await mails.all()) {
    const body = (await mail.locator('pre').textContent()) ?? '';
    const link = new RegExp(`https?://\\S+/${path}#\\S+`, 'u').exec(body)?.[0];
    if (link !== undefined) return link;
  }
  throw new Error(`no ${path} link for ${email}`);
}

/** Opens the emailed confirmation link and confirms, as the person would. */
export async function confirmEmail(page: Page, locale: Locale, email: string): Promise<void> {
  const t = createTranslator(locale);
  await page.goto(await emailedLink(page, locale, email, 'confirm-email'));
  await page
    .getByRole('form', { name: t('confirmEmail.title') })
    .getByRole('button', { name: t('emails.confirmButton') })
    .click();
  await expect(page.getByRole('status')).toHaveText(t('confirmEmail.confirmed'));
}

/**
 * Signs up with the adult box ticked and, unless told not to, confirms the email from the
 * development mailbox, ending on the app's home page.
 */
export async function signUp(
  page: Page,
  locale: Locale = 'en',
  email = uniqueEmail(),
  { tour = false, confirm = true }: { readonly tour?: boolean; readonly confirm?: boolean } = {},
): Promise<string> {
  const t = createTranslator(locale);
  if (!tour) await skipTour(page);
  await page.goto(`/${locale}/signup`);
  await page.getByLabel(t('auth.name'), { exact: true }).fill('Ana López');
  await page.getByLabel(t('auth.email'), { exact: true }).fill(email);
  await page.getByLabel(t('auth.password'), { exact: true }).fill(password);
  await page.getByLabel(t('auth.adultConfirm')).check();
  await page.getByRole('button', { name: t('auth.createAccount') }).click();
  await nameSchool(page, locale);
  if (confirm) {
    await confirmEmail(page, locale, email);
    await page.goto(`/${locale}/app`);
    await expect(page).toHaveURL(appPath(locale));
  }
  return email;
}

export async function logIn(
  page: Page,
  locale: Locale,
  email: string,
  withPassword = password,
): Promise<void> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/login`);
  await page.getByLabel(t('auth.email'), { exact: true }).fill(email);
  await page.getByLabel(t('auth.password'), { exact: true }).fill(withPassword);
  await page.getByRole('button', { name: t('auth.logIn') }).click();
}

/**
 * After a sign-in from a second browser while the account is in use in another one: checks the
 * "already signed in on another device" page and chooses "Continue here".
 */
export async function continueHere(page: Page, locale: Locale): Promise<void> {
  const t = createTranslator(locale);
  await expect(page).toHaveURL(new RegExp(`/${locale}/login/confirm`));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('signInConfirm.title'));
  await page.getByRole('button', { name: t('signInConfirm.continue') }).click();
}

/** Signs in through the local stand-in for Google's account picker. */
export async function continueWithGoogle(
  page: Page,
  locale: Locale,
  email: string,
  name = 'Ana Google',
): Promise<void> {
  const t = createTranslator(locale);
  await skipTour(page);
  await page.goto(`/${locale}/login`);
  await page.getByRole('link', { name: t('auth.continueWithGoogle') }).click();
  await expect(page.getByRole('heading', { name: t('localGoogle.title') })).toBeVisible();
  await page.getByLabel(t('localGoogle.email')).fill(email);
  await page.getByLabel(t('localGoogle.name')).fill(name);
  await page.getByRole('button', { name: t('localGoogle.continue') }).click();
  // A new account names its school first; a returning one goes straight in.
  await expect(page).toHaveURL(new RegExp(`/${locale}/(app|name-school)$`));
  if (page.url().endsWith('/name-school')) await nameSchool(page, locale);
}

/** Opens a page from the app's menu, opening the group it waits in first. */
export async function openFromMenu(page: Page, locale: Locale, name: string): Promise<void> {
  const menu = page.getByRole('navigation', { name: createTranslator(locale)('app.name') });
  const link = menu.getByRole('link', { name, exact: true, includeHidden: true });
  // Signing in may still be under way: wait for the menu before asking what is open in it.
  await link.waitFor({ state: 'attached' });
  const group = menu
    .locator('details')
    .filter({ has: page.getByRole('link', { name, exact: true, includeHidden: true }) });
  if ((await group.count()) > 0 && (await group.getAttribute('open')) === null) {
    await group.locator('summary').click();
  }
  await link.click();
}

/** Opens a folded section of a page, unless it is open already. */
export async function openFold(page: Page, title: string): Promise<void> {
  const fold = page
    .locator('details.fold')
    .filter({ has: page.getByText(title, { exact: true }) })
    .first();
  if ((await fold.getAttribute('open')) === null) await fold.locator('summary').first().click();
}

/** Opens every "More options" in sight that is still closed. */
export async function openMore(scope: Page | Locator): Promise<void> {
  await scope.locator('details.more-options').first().waitFor({ state: 'attached' });
  const closed = scope
    .locator('details.more-options:not([open]) > summary')
    .filter({ visible: true });
  while ((await closed.count()) > 0) await closed.first().click();
}

/** Creates a class with Ana Zayas, Ben Acosta and Cara Morales; returns its page's path. */
export async function classWithStudents(page: Page, locale: Locale): Promise<string> {
  const t = createTranslator(locale);
  await page.getByRole('link', { name: t('nav.classes'), exact: true }).click();
  const form = page.getByRole('form', { name: t('classes.newClass') });
  await form.getByLabel(t('classes.name')).fill('Historia 6');
  await form.getByRole('button', { name: t('classes.create') }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Historia 6');

  const importForm = page.getByRole('form', { name: t('students.importTitle') });
  await importForm.getByLabel(t('students.file')).setInputFiles({
    name: 'roster.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('First name,Last name\nAna,Zayas\nBen,Acosta\nCara,Morales\n', 'utf8'),
  });
  await importForm.getByRole('button', { name: t('students.import') }).click();
  await expect(page.getByRole('status')).toHaveText(t('students.imported', { count: 3 }));
  return new URL(page.url()).pathname;
}

/**
 * Opens a tab of a student's page: with TeacherHubPro 2.0 it opens on the learning profile, and
 * grades, contacts and the timeline are under "Grades and work", notes under "Notes and insight".
 */
export async function studentTab(
  page: Page,
  locale: Locale,
  tab: 'skills.tabWork' | 'skills.tabNotes',
): Promise<void> {
  const t = createTranslator(locale);
  await page
    .getByRole('navigation', { name: t('skills.tabsLabel') })
    .getByRole('link', { name: t(tab) })
    .click();
  await expect(page).toHaveURL(/[?&]tab=/u);
}

/**
 * The student's row in the "New links" table, by the name in its own cell. Never by the row's text:
 * the row also shows a random link, and now and then its code happens to contain "ana".
 */
export const issuedLink = (issued: Locator, name: string): Locator =>
  issued
    .getByRole('row')
    .filter({ has: issued.page().getByRole('cell', { name: new RegExp(`^${name}(?= |$)`, 'u') }) })
    .getByTestId('student-link');

/** Issues the class's links and returns the one for the named student. */
export async function studentLink(
  page: Page,
  locale: Locale,
  classPath: string,
  name: string,
): Promise<string> {
  const t = createTranslator(locale);
  await page.goto(`${classPath}/student-links`);
  await page.getByRole('button', { name: t('studentLinks.issue') }).click();
  const issued = page.getByRole('region', { name: t('studentLinks.issuedTitle') });
  return (await issuedLink(issued, name).getAttribute('href')) ?? '';
}

/** Sets how the signed-in teacher's school prints plans (Settings → Your school). */
export async function choosePlanFormat(
  page: Page,
  locale: Locale,
  format: 'classic' | 'simple',
): Promise<void> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/settings`);
  const school = page.getByRole('region', { name: t('settings.school') });
  await school
    .getByLabel(t('settings.planFormat'))
    .selectOption({ label: t(`settings.planFormat_${format}`) });
  await school.getByRole('button', { name: t('settings.save') }).click();
  await expect(school.getByRole('status')).toHaveText(t('settings.saved'));
}

/** Asks the assistant (the worker's scripted stand-in in tests) for a worksheet. */
export async function writeWorksheet(page: Page, locale: Locale, topic: string): Promise<void> {
  const t = createTranslator(locale);
  await page.goto(`/${locale}/app/assistant`);
  const form = page.getByRole('form', { name: t('assistant.title') });
  await form.getByLabel(t('assistant.type')).selectOption('worksheet');
  await form.getByLabel(t('assistant.topic')).fill(topic);
  await form.getByRole('button', { name: t('assistant.submit') }).click();
  await expect(page).toHaveURL(/\/assistant\/[^/]+$/, { timeout: 30_000 });
  await expect(page).not.toHaveURL(/\/jobs\//);
}

/** The page's structured data for search engines (every JSON-LD script), parsed. */
export async function structuredData(page: Page): Promise<Record<string, unknown>[]> {
  const scripts = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((elements) => elements.map((element) => element.textContent));
  return scripts.map((text) => JSON.parse(text) as Record<string, unknown>);
}

/** Selects a word in an adapted version's text box and presses its Bold button. */
export async function makeBold(scope: Locator, box: Locator, word: string, button: string) {
  await box.evaluate((element, chosen) => {
    const node = [...element.childNodes].find((child) => child.textContent?.includes(chosen));
    if (node === undefined) throw new Error(`no "${chosen}" in the box`);
    const start = (node.textContent ?? '').indexOf(chosen);
    window.getSelection()?.setBaseAndExtent(node, start, node, start + chosen.length);
  }, word);
  await scope.getByRole('button', { name: button }).first().click();
  await expect(box.locator('strong')).toHaveText(word);
}
