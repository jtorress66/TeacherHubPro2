import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { setPreviewOf } from './database.ts';
import { classWithStudents, signUp, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

const fitsTheScreen = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

/** A family's private link, from the class's page of links. */
async function portalLink(page: Page, locale: Locale, classPath: string, name: string) {
  const t = createTranslator(locale);
  await page.goto(`${classPath}/portal-links`);
  await page
    .getByRole('form', { name: `${t('portalLinks.showLink')}: ${name}` })
    .getByRole('button')
    .click();
  const link = page.getByTestId('portal-link').first();
  await expect(link).toHaveAttribute('href', /\/p\//u);
  return (await link.getAttribute('href')) ?? '';
}

async function familyPhone(browser: Browser, url: string): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
  const page = await context.newPage();
  await page.goto(url);
  return page;
}

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  // Learning-differences support, part 5B gate: a family sees only the supports the teacher chose
  // to share, in plain words with an idea for home; a new support stays hidden; one turned off, or
  // sharing that stops, disappears at once; another family sees nothing of it.
  test(`a family sees only the supports the teacher shares (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(240_000);
    const email = await signUp(page, locale, uniqueEmail('family-supports'));
    const classPath = await classWithStudents(page, locale);
    await page.goto(classPath);
    await page.getByRole('link', { name: 'Zayas', exact: true }).click();
    await expect(page).toHaveURL(/\/students\/[^/]+$/u);
    const studentPath = new URL(page.url()).pathname;
    const card = page.locator('#family-supports');
    await expect(card.getByText(t('familySupports.shareNone'))).toBeVisible();

    const setSupports = async (names: readonly ('read_aloud' | 'extra_time' | 'visuals')[]) => {
      await page.goto(studentPath);
      const form = page.getByRole('form', { name: t('skills.supportsTitle') });
      for (const name of ['read_aloud', 'extra_time', 'visuals'] as const) {
        await form
          .getByRole('checkbox', { name: t(`skills.support_${name}`), exact: true })
          .setChecked(names.includes(name));
      }
      await form.getByRole('button', { name: t('skills.supportsSave') }).click();
      await expect(
        page.getByRole('status').filter({ hasText: t('skills.supportsSaved') }),
      ).toBeVisible();
    };
    await setSupports(['read_aloud', 'extra_time']);

    // Nothing is shared yet, and Ana's family sees nothing.
    await expect(page.getByTestId('family-supports-status')).toHaveText(
      t('familySupports.statusNot'),
    );
    const url = await portalLink(page, locale, classPath, 'Ana Zayas');
    const family = await familyPhone(browser, url);
    const title = t('familySupports.portalTitle', { name: 'Ana' });
    await expect(family.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(family.getByRole('heading', { name: title })).toHaveCount(0);

    // The teacher ticks one, sees exactly what the family will read, and saves.
    await page.goto(studentPath);
    const share = page.getByRole('form', { name: t('familySupports.shareTitle') });
    await expect(share.getByText(t('familySupports.sharePreviewNone'))).toBeVisible();
    await share.getByRole('checkbox', { name: t('skills.support_read_aloud') }).check();
    await expect(share.getByTestId('family-support')).toContainText(
      t('familySupports.home_read_aloud'),
    );
    expect(await axe(page)).toEqual([]);
    await card.screenshot({ path: test.info().outputPath(`share-${locale}.png`) });
    await share.getByRole('button', { name: t('familySupports.shareSave') }).click();
    await expect(
      page.getByRole('status').filter({ hasText: t('familySupports.saved') }),
    ).toBeVisible();
    await expect(page.getByTestId('family-supports-status')).toHaveText(
      t('familySupports.statusShared', { count: 1 }),
    );

    // The family sees that one, on a small phone, and nothing of the other.
    await family.reload();
    await expect(family.getByRole('heading', { name: title })).toBeVisible();
    const shown = family.getByTestId('family-support');
    await expect(shown).toHaveCount(1);
    await expect(shown).toContainText(t('familySupports.school_read_aloud'));
    await expect(shown).toContainText(t('familySupports.home_read_aloud'));
    await expect(family.locator('main')).not.toContainText(t('familySupports.school_extra_time'));
    expect(await fitsTheScreen(family)).toBe(true);
    expect(await axe(family)).toEqual([]);
    await family
      .locator('section', { has: family.getByRole('heading', { name: title }) })
      .screenshot({ path: test.info().outputPath(`family-${locale}.png`) });

    // Ben's family sees nothing of it.
    const other = await familyPhone(
      browser,
      await portalLink(page, locale, classPath, 'Ben Acosta'),
    );
    await expect(other.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(other.getByTestId('family-support')).toHaveCount(0);

    // A support added later stays hidden. The shared one disappears once it is turned off.
    await setSupports(['read_aloud', 'extra_time', 'visuals']);
    await family.reload();
    await expect(shown).toHaveCount(1);
    await setSupports(['extra_time', 'visuals']);
    await family.reload();
    await expect(family.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(shown).toHaveCount(0);

    // Shared again, then stopped with one button.
    await share.getByRole('checkbox', { name: t('skills.support_visuals') }).check();
    await share.getByRole('button', { name: t('familySupports.shareSave') }).click();
    await expect(page.getByTestId('family-supports-status')).toHaveText(
      t('familySupports.statusShared', { count: 1 }),
    );
    await family.reload();
    await expect(shown).toContainText(t('familySupports.school_visuals'));
    await page.getByRole('button', { name: t('familySupports.shareStop') }).click();
    await expect(
      page.getByRole('status').filter({ hasText: t('familySupports.stopped') }),
    ).toBeVisible();
    await family.reload();
    await expect(family.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(shown).toHaveCount(0);

    // With 2.0 turned off for the school, the portal shows none of it.
    await share.getByRole('checkbox', { name: t('skills.support_visuals') }).check();
    await share.getByRole('button', { name: t('familySupports.shareSave') }).click();
    await expect(page.getByTestId('family-supports-status')).toHaveText(
      t('familySupports.statusShared', { count: 1 }),
    );
    await setPreviewOf(email, false);
    await family.reload();
    await expect(family.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(shown).toHaveCount(0);
    for (const one of [family, other]) await one.context().close();
  });
}
