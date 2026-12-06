import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { flaggedBlogPost, makeSuperAdmin } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

// The worker picks up the job within a minute or so.
const draftWaitMs = 120_000;

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze())
    .violations;

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`the assistant drafts the week's social posts; a super admin copies and marks one posted (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await makeSuperAdmin(await signUp(page, locale, uniqueEmail('social')));
    const path = await flaggedBlogPost(locale, randomUUID().slice(0, 8));

    await page.goto(`/${locale}/app/super-admin`);
    await page.getByRole('link', { name: t('social.nav') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('social.title'));
    await expect(page.getByText(t('social.howTo'))).toBeVisible();

    // Drafts appear for the new post: a LinkedIn and a YouTube post, each with its link.
    const draft = (channel: string) =>
      page
        .getByRole('listitem')
        .filter({ has: page.getByRole('link', { name: path }) })
        .filter({ has: page.getByRole('heading', { name: new RegExp(`^${channel}`, 'u') }) })
        .first();
    await expect(async () => {
      if (!(await draft('LinkedIn').isVisible())) {
        const draftNow = page.getByRole('button', { name: t('social.draftNow') });
        if (await draftNow.isEnabled()) await draftNow.click();
        await page.waitForTimeout(4000);
        await page.reload();
      }
      await expect(draft('LinkedIn')).toBeVisible({ timeout: 1000 });
      await expect(draft('YouTube')).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: draftWaitMs, intervals: [5000] });
    await expect(draft('LinkedIn')).toContainText(path);
    await expect(draft('LinkedIn')).toContainText(t('social.status_pending'));
    expect(await axe(page)).toEqual([]);

    await draft('LinkedIn')
      .getByRole('button', { name: t('social.markPosted') })
      .click();
    await expect(draft('LinkedIn')).toContainText(t('social.status_posted'));
    await expect(
      draft('LinkedIn').getByRole('button', { name: t('social.markPosted') }),
    ).toHaveCount(0);
  });
}
