import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { joinSchoolOf, makePrincipal, makeSchoolAdmin, setPreviewOf } from './database.ts';
import {
  classWithStudents,
  continueHere,
  logIn,
  signUp,
  skipTour,
  uniqueEmail,
} from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const fitsTheScreen = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

const detail = 'Skipped two lines on page 4';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // Learning-differences support, part 4 gate: a teacher logs what they see in a few taps; the
  // app shows the pattern and suggests supports, then the specialist, by fixed rules; a condition's
  // name is refused; the summary prints; nobody else in the school can see any of it.
  test(`a teacher's observation log shows patterns, prints, and stays private (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    const email = await signUp(page, locale, uniqueEmail('observe'));
    const classPath = await classWithStudents(page, locale);
    await page.goto(classPath);
    await page.getByRole('link', { name: 'Zayas', exact: true }).click();
    await expect(page).toHaveURL(/\/students\/[^/]+$/u);
    const studentUrl = new URL(page.url()).pathname;
    await page
      .getByRole('navigation', { name: t('skills.tabsLabel') })
      .getByRole('link', { name: t('observe.tab') })
      .click();
    await expect(page.getByText(t('observe.privacy'))).toBeVisible();
    await expect(page.getByText(t('observe.always'))).toBeVisible();
    await expect(page.getByText(t('observe.patternsEmpty'))).toBeVisible();

    const form = page.getByRole('form', { name: t('observe.quickTitle') });
    const area = form.locator('.sight-area.area-reading');
    const openReading = () => area.locator('summary').click();
    const entries = page.getByTestId('observation');
    const log = async (days: number, tried?: 'no') => {
      const before = await entries.count();
      // The form starts again, empty, after each save.
      await expect(form.getByRole('checkbox', { checked: true, includeHidden: true })).toHaveCount(
        0,
      );
      await openReading();
      await area.getByText(t('observe.sighting_loses_place')).click();
      await form.getByLabel(t('observe.seenOn')).fill(daysAgo(days));
      if (tried !== undefined) {
        await form.getByText(t('observe.more')).click();
        await form.getByLabel(t('observe.tried'), { exact: true }).selectOption('reading_ruler');
        await form.getByRole('radio', { name: t('observe.helped_no'), exact: true }).check();
      }
      await form.getByRole('button', { name: t('observe.save') }).click();
      await expect(entries).toHaveCount(before + 1);
    };

    // Nothing tapped is refused. A condition's name is refused, and what was tapped is kept.
    await form.getByRole('button', { name: t('observe.save') }).click();
    await expect(form.getByText(t('errors.required'))).toBeVisible();
    await openReading();
    await area.getByText(t('observe.sighting_loses_place')).click();
    await area.getByText(t('observe.sighting_reads_slowly')).click();
    await expect(area.locator('.sight-count')).toHaveText(t('observe.chosen', { count: 2 }));
    await form.getByText(t('observe.more')).click();
    await form.getByLabel(t('observe.detail')).fill('Maybe dyslexia');
    await form.getByRole('button', { name: t('observe.save') }).click();
    await expect(form.getByText(t('errors.names_a_condition'))).toBeVisible();
    await expect(area.getByRole('checkbox', { checked: true })).toHaveCount(2);
    await form.getByLabel(t('observe.detail')).fill(detail);
    await form.getByLabel(t('observe.setting')).selectOption('small_group');
    await form.getByRole('button', { name: t('observe.save') }).click();
    await expect(page.getByRole('status')).toHaveText(t('observe.saved'));
    await expect(entries).toHaveCount(1);
    await expect(entries.first()).toContainText(detail);

    // Three days over two weeks: supports to try, with the reason.
    await log(8);
    const pattern = page.getByTestId('pattern-reading');
    await expect(pattern).toContainText(t('observe.days', { count: 2 }));
    await expect(pattern.getByText(t('observe.tryTitle', { count: 2 }))).toHaveCount(0);
    await log(16, 'no');
    await expect(pattern.getByText(t('observe.tryTitle', { count: 3 }))).toBeVisible();
    await expect(pattern).toContainText(t('skills.support_reading_ruler'));
    await expect(page.getByRole('list', { name: t('observe.didNotTitle') })).toContainText(
      t('skills.support_reading_ruler'),
    );

    // Six days over six weeks, with something tried that didn't help: the specialist.
    await log(24);
    await log(32);
    await log(44);
    await expect(pattern.getByText(t('observe.specialistTitle'))).toBeVisible();
    expect(await axe(page)).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`observations-${locale}.png`),
      fullPage: true,
    });

    // The same on a small phone.
    await page.setViewportSize({ width: 320, height: 640 });
    await openReading();
    expect(await fitsTheScreen(page)).toBe(true);
    await page.screenshot({ path: test.info().outputPath(`phone-${locale}.png`), fullPage: true });
    await page.setViewportSize({ width: 1280, height: 720 });

    // Change the latest entry, then delete the oldest.
    await entries.first().getByRole('link').click();
    const change = page.getByRole('form', { name: t('observe.editTitle') });
    await expect(change.getByLabel(t('observe.detail'))).toHaveValue(detail);
    await change.getByLabel(t('observe.detail')).fill('Read half a page alone');
    await change.getByRole('button', { name: t('observe.saveChanges') }).click();
    await expect(entries.first()).toContainText('Read half a page alone');
    await expect(entries).toHaveCount(6);
    await entries.last().getByRole('button').click();
    await expect(entries).toHaveCount(5);

    // The printed summary: what was seen and tried, and that it is not a diagnosis.
    await page
      .getByRole('link', { name: t('observe.print') })
      .first()
      .click();
    await expect(page.getByText(t('observe.summaryNote'))).toBeVisible();
    await expect(page.getByRole('table')).toContainText('Read half a page alone');
    await expect(page.getByRole('row')).toHaveCount(6);
    expect(await axe(page)).toEqual([]);
    const printUrl = page.url();
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByText(t('observe.summaryShare'))).toBeHidden();
    await page.emulateMedia({ media: 'screen' });

    // The school's admin may open the student, but finds an empty log and no summary; a
    // principal, a colleague and another school find nothing of it either.
    const roles = [
      ['admin', makeSchoolAdmin],
      ['principal', makePrincipal],
      ['colleague', null],
    ] as const;
    for (const [name, promote] of roles) {
      const other = await (await browser.newContext()).newPage();
      const otherEmail = await signUp(other, locale, uniqueEmail(`observe-${name}`));
      await joinSchoolOf(otherEmail, email);
      if (promote !== null) await promote(otherEmail);
      // Changing school signs them out; they come back as part of this one.
      await other.context().clearCookies();
      await skipTour(other);
      await logIn(other, locale, otherEmail);
      await continueHere(other, locale);
      await expect(other).toHaveURL(new RegExp(`/${locale}/app`));
      await other.goto(`${studentUrl}?tab=observations`);
      if (name === 'admin') {
        await expect(other.getByRole('heading', { level: 1 })).toHaveText('Ana Zayas');
        await expect(other.getByText(t('observe.timelineEmpty'))).toBeVisible();
      }
      await expect(other.getByTestId('observation')).toHaveCount(0);
      await expect(other.getByText('Read half a page alone')).toHaveCount(0);
      expect((await other.goto(printUrl))?.status()).toBe(404);
      await other.context().close();
    }

    // With 2.0 turned off there is no log to open.
    await setPreviewOf(email, false);
    expect((await page.goto(printUrl))?.status()).toBe(404);
  });
}
