import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, localeInfo, type Locale } from '@thp/i18n';
import { makeSuperAdmin } from './database.ts';
import { signUp, structuredData, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations;

const body = [
  'Use this checklist the week before a parent-teacher conference.',
  '',
  '## The checklist',
  '',
  '- ☐ Send the invitation with two times to choose from',
  '- ☐ Gather recent work and grades',
  '- ☐ Write down one strength and one goal',
  '',
  'Family: ____________ Date: ________',
  '',
  '## How to use it',
  '',
  'Print it and keep it with your grade book. Plan the follow-up in [TeacherHubPro](/en/features).',
  '',
  'A useful paragraph for teachers who meet families every term. '.repeat(4),
].join('\n');

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a super admin publishes a free resource that readers find under Free resources, ready to print (${locale})`, async ({
    page,
    request,
  }) => {
    test.setTimeout(120_000);
    await makeSuperAdmin(await signUp(page, locale, uniqueEmail('editor')));
    const title = `Conference checklist ${randomUUID().slice(0, 8)}`;

    // Start a free resource, write it and publish it.
    await page.goto(`/${locale}/app/super-admin/blog`);
    const start = page.getByRole('form', { name: t('blog.admin.newPost') });
    await start.getByLabel(t('blog.admin.kind')).selectOption('resource');
    await start.getByLabel(t('blog.admin.category')).selectOption('families');
    await start.getByLabel(t('blog.admin.language')).selectOption(locale);
    await start.getByLabel(t('blog.admin.postTitle')).fill(title);
    await start.getByRole('button', { name: t('blog.admin.create') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title, { timeout: 15_000 });
    const write = page.getByRole('form', {
      name: t('blog.admin.write', { language: localeInfo[locale].nativeName }),
    });
    await write
      .getByLabel(t('blog.admin.description'))
      .fill('A free printable checklist to prepare a parent-teacher conference, step by step.');
    await write.getByLabel(t('blog.admin.body')).fill(body);
    await write.getByRole('button', { name: t('blog.admin.save') }).click();
    await expect(write.getByRole('status')).toHaveText(t('blog.admin.saved'));
    const slug = await write.getByLabel(t('blog.admin.slug')).inputValue();
    await page
      .getByRole('form', { name: t('blog.admin.publish') })
      .getByRole('button', { name: t('blog.admin.publish') })
      .click();
    await expect(
      page.getByRole('status').filter({ hasText: t('blog.admin.publishedNotice') }),
    ).toBeVisible();

    // The editors' list keeps it with the free resources, apart from the blog posts.
    await page.goto(`/${locale}/app/super-admin/blog`);
    const allPosts = page.getByRole('region', { name: t('blog.admin.allPosts') });
    await expect(
      allPosts.getByRole('list', { name: t('blog.admin.resources') }).getByText(title),
    ).toBeVisible();
    await expect(
      allPosts.getByRole('list', { name: t('blog.admin.articles') }).getByText(title),
    ).toHaveCount(0);

    // Readers find it from the footer, under Free resources, and not on the blog.
    await page.goto(`/${locale}`);
    await page
      .getByRole('contentinfo')
      .getByRole('link', { name: t('blog.resources.nav') })
      .click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/resources$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('blog.resources.title'));
    // A card stays card-sized, even when it is the only one, and its picture is a wide strip.
    const card = page.getByRole('listitem').filter({ hasText: title });
    // Leave only this card on the page, as on a site with its first resource.
    await card.evaluate((item) => {
      for (const other of [...(item.parentElement?.children ?? [])]) {
        if (other !== item) other.remove();
      }
    });
    const cardBox = await card.boundingBox();
    const picture = await card.locator('img').boundingBox();
    expect(cardBox?.width ?? 0).toBeLessThan((page.viewportSize()?.width ?? 0) / 2);
    expect(picture?.height ?? 0).toBeLessThan(picture?.width ?? 0);
    await page.getByRole('link', { name: title }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/resources/${slug}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(
      page.getByText(t('blog.resources.kicker'), { exact: false }).first(),
    ).toBeVisible();
    // The link the writer typed into the resource (the AI writer moves links to the language).
    await expect(
      page.getByRole('article').getByRole('link', { name: 'TeacherHubPro', exact: true }),
    ).toHaveAttribute('href', '/en/features');
    await expect(page.getByRole('button', { name: t('blog.resources.print') })).toBeVisible();
    const data = (await structuredData(page)).find((item) => item['@type'] === 'LearningResource');
    expect(data).toMatchObject({ name: title, isAccessibleForFree: true, inLanguage: locale });
    expect(await axe(page)).toEqual([]);

    // Printed, only the resource is on the page.
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByRole('button', { name: t('blog.resources.print') })).toBeHidden();
    await expect(page.locator('.m-header')).toBeHidden();
    await expect(page.getByText('Gather recent work and grades', { exact: false })).toBeVisible();
    await page.emulateMedia({ media: 'screen' });

    expect((await request.get(`/${locale}/blog/${slug}`)).status()).toBe(404);
    const blog = await (await request.get(`/${locale}/blog`)).text();
    expect(blog).not.toContain(title);
    expect(await (await request.get('/sitemap.xml')).text()).toContain(
      `/${locale}/resources/${slug}`,
    );
  });
}
