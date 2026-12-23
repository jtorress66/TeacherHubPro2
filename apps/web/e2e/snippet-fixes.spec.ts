import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { flaggedBlogPost, makeSuperAdmin } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

// The worker picks up the job within a minute or so.
const draftWaitMs = 100_000;

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`the SEO agent drafts better search titles; a super admin uses one and dismisses another (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await makeSuperAdmin(await signUp(page, locale, uniqueEmail('seo-fixes')));
    const used = await flaggedBlogPost(locale, randomUUID().slice(0, 8));
    const dismissed = await flaggedBlogPost(locale, randomUUID().slice(0, 8));

    await page.goto(`/${locale}/app/super-admin/seo`);
    const section = page.getByRole('article', { name: t('seo.suggested.title') });
    await expect(section.getByText(t('seo.suggested.intro'))).toBeVisible();
    const suggest = section.getByRole('button', { name: t('seo.suggested.suggest') });

    // Drafts appear for both flagged posts, each named by its address. A run that was already
    // going may have picked its posts before these existed, so ask again whenever none is running.
    const fix = (path: string) =>
      section.getByRole('listitem').filter({ has: page.getByRole('heading', { name: path }) });
    await expect(async () => {
      await page.reload();
      await expect(section).toBeVisible();
      const ready = (await fix(used).count()) > 0 && (await fix(dismissed).count()) > 0;
      if (!ready && (await suggest.isVisible())) await suggest.click();
      await expect(fix(used)).toBeVisible({ timeout: 1000 });
      await expect(fix(dismissed)).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: draftWaitMs, intervals: [5000] });
    await expect(fix(used)).toContainText(t('seo.suggested.reason_title_short'));
    expect(await axe(page)).toEqual([]);

    // Use this: the post's title becomes the draft; its address stays.
    const newTitle = (await fix(used).locator('dd strong').first().textContent()) ?? '';
    expect(newTitle.length).toBeGreaterThanOrEqual(30);
    await fix(used)
      .getByRole('button', { name: t('seo.suggested.use') })
      .click();
    await expect(fix(used)).toHaveCount(0);

    // Dismiss: the draft goes away and the post keeps its title.
    await fix(dismissed)
      .getByRole('button', { name: t('seo.suggested.dismiss') })
      .click();
    await expect(fix(dismissed)).toHaveCount(0);

    await page.goto(used);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(newTitle);
    await page.goto(dismissed);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Plan /u);
  });
}
