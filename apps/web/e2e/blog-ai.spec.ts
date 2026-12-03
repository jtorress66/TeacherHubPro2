import { expect, test } from '@playwright/test';
import { createTranslator, localeInfo, type Locale } from '@thp/i18n';
import { makeSuperAdmin } from './database.ts';
import { signUp, uniqueEmail } from './helpers.ts';

// The worker answers with its stand-in replies, so this costs nothing and runs offline.
const jobWait = { timeout: 60_000 };

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const other: Locale = locale === 'en' ? 'es' : 'en';

  test(`a super admin gets topic ideas, an AI draft and a translation, all as drafts (${locale})`, async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await makeSuperAdmin(await signUp(page, locale, uniqueEmail('editor')));
    await page.goto(`/${locale}/app/super-admin/blog`);

    // Suggest topics: the worker suggests them and the page lists them when it is done.
    const help = page.getByRole('region', { name: t('blog.ai.title') });
    await help
      .getByRole('form', { name: t('blog.ai.suggest') })
      .getByRole('button', { name: t('blog.ai.suggest') })
      .click();
    const topics = page.getByRole('region', { name: new RegExp(t('blog.ai.topicsTitle')) });
    await expect(topics).toBeVisible(jobWait);
    const first = topics.getByRole('listitem').first();
    const title = (await first.locator('strong').textContent()) ?? '';
    expect(title).toMatch(/^Local topic/u);

    // Draft this post: the worker writes it, then the editor opens on the new draft.
    await first.getByRole('button', { name: t('blog.ai.draftThis') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title, jobWait);
    const write = page.getByRole('form', {
      name: t('blog.admin.write', { language: localeInfo[locale].nativeName }),
    });
    await expect(write.getByLabel(t('blog.admin.body'))).toHaveValue(/## Why it matters/u);
    await expect(write.getByLabel(t('blog.admin.body'))).toHaveValue(
      new RegExp(`/${locale}/free-tools/rubric-maker`),
    );
    const languages = page.getByRole('navigation', { name: t('blog.admin.languages') });
    await expect(
      languages.getByRole('link', { name: new RegExp(`^${localeInfo[locale].nativeName}`) }),
    ).toContainText(t('blog.admin.status_draft'));

    // Translate: the other language comes back as a draft too.
    const translate = page.getByRole('form', { name: t('blog.ai.translateTitle') });
    await translate.getByLabel(localeInfo[other].nativeName).check();
    await translate.getByRole('button', { name: t('blog.ai.translate') }).click();
    await expect(page.getByRole('status').filter({ hasText: t('blog.ai.translated') })).toBeVisible(
      jobWait,
    );
    await expect(
      languages.getByRole('link', { name: new RegExp(`^${localeInfo[other].nativeName}`) }),
    ).toContainText(t('blog.admin.status_draft'));
  });
}
