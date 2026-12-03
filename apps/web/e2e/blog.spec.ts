import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, localeInfo, type Locale } from '@thp/i18n';
import { makeSuperAdmin } from './database.ts';
import { signUp, structuredData, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations;

const cover = {
  name: 'classroom.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  ),
};

const body = [
  '## Start with the standards',
  '',
  'Pick the standards first, then plan each day. Try the [free rubric maker](/en/free-tools/rubric-maker).',
  '',
  '- Monday: introduce the idea',
  '- Friday: a short quiz',
  '',
  'A useful paragraph for teachers who plan in two languages. '.repeat(6),
].join('\n');

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);
  const other: Locale = locale === 'en' ? 'es' : 'en';

  test(`a super admin writes, publishes and unpublishes a blog post that readers find (${locale})`, async ({
    page,
    request,
  }) => {
    test.setTimeout(120_000);
    await makeSuperAdmin(await signUp(page, locale, uniqueEmail('editor')));
    const title = `Planning ${randomUUID().slice(0, 8)}`;

    // Start a draft from Super admin → Blog posts.
    await page.goto(`/${locale}/app/super-admin`);
    await page.getByRole('link', { name: t('blog.admin.title') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('blog.admin.title'));
    const start = page.getByRole('form', { name: t('blog.admin.newPost') });
    await start.getByLabel(t('blog.admin.category')).selectOption('lesson-planning');
    await start.getByLabel(t('blog.admin.language')).selectOption(locale);
    await start.getByLabel(t('blog.admin.postTitle')).fill(title);
    await start.getByRole('button', { name: t('blog.admin.create') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title, { timeout: 15_000 });
    expect(await axe(page)).toEqual([]);

    // Publishing an unfinished draft says what is missing.
    const publish = page.getByRole('form', { name: t('blog.admin.publish') });
    await publish.getByRole('button', { name: t('blog.admin.publish') }).click();
    await expect(publish.getByRole('alert')).toHaveText(t('blog.admin.problem_description'));

    // Write it, add a cover, and publish.
    const write = page.getByRole('form', {
      name: t('blog.admin.write', { language: localeInfo[locale].nativeName }),
    });
    await write
      .getByLabel(t('blog.admin.description'))
      .fill('How to plan a week of lessons around the standards, one day at a time.');
    await write.getByLabel(t('blog.admin.body')).fill(body);
    await write.getByLabel(t('blog.admin.coverAlt')).fill('A teacher planning at her desk');
    await write.getByRole('button', { name: t('blog.admin.save') }).click();
    await expect(write.getByRole('status')).toHaveText(t('blog.admin.saved'));
    const slug = await write.getByLabel(t('blog.admin.slug')).inputValue();
    const coverForm = page.getByRole('form', { name: t('blog.admin.cover') });
    await coverForm.getByLabel(t('blog.admin.cover')).setInputFiles(cover);
    await coverForm.getByRole('button', { name: t('blog.admin.uploadCover') }).click();
    await expect(coverForm.getByRole('status')).toHaveText(t('blog.admin.coverSaved'));
    await page
      .getByRole('form', { name: t('blog.admin.publish') })
      .getByRole('button', { name: t('blog.admin.publish') })
      .click();
    await expect(
      page.getByRole('status').filter({ hasText: t('blog.admin.publishedNotice') }),
    ).toBeVisible();

    // A version in another language stays a draft: not public.
    await page
      .getByRole('navigation', { name: t('blog.admin.languages') })
      .getByRole('link', { name: new RegExp(`^${localeInfo[other].nativeName}`) })
      .click();
    const writeOther = page.getByRole('form', {
      name: t('blog.admin.write', { language: localeInfo[other].nativeName }),
    });
    await writeOther.getByLabel(t('blog.admin.postTitle')).fill(`${title} (${other})`);
    await writeOther.getByLabel(t('blog.admin.slug')).fill(`${slug}-${other}`);
    await writeOther.getByRole('button', { name: t('blog.admin.save') }).click();
    await expect(writeOther.getByRole('status')).toHaveText(t('blog.admin.saved'));
    expect((await request.get(`/${other}/blog/${slug}-${other}`)).status()).toBe(404);

    // Readers find it on the blog, in the menu's language, with its details for search engines.
    await page.goto(`/${locale}`);
    await page
      .getByRole('navigation', { name: t('marketing.nav.label') })
      .getByRole('link', { name: t('blog.nav') })
      .click();
    await page.getByRole('link', { name: title }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/blog/${slug}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.getByRole('link', { name: 'free rubric maker' })).toHaveAttribute(
      'href',
      '/en/free-tools/rubric-maker',
    );
    await expect(page.getByRole('img', { name: 'A teacher planning at her desk' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: t('marketing.nav.startTrial') }).last(),
    ).toBeVisible();
    const article = (await structuredData(page)).find((item) => item['@type'] === 'BlogPosting');
    expect(article).toMatchObject({ headline: title, inLanguage: locale });
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      new RegExp(`/${locale}/blog/${slug}$`),
    );
    expect(await axe(page)).toEqual([]);

    const rss = await request.get(`/${locale}/blog/rss.xml`);
    expect(rss.headers()['content-type']).toContain('application/rss+xml');
    expect(await rss.text()).toContain(`/${locale}/blog/${slug}</link>`);
    expect(await (await request.get('/sitemap.xml')).text()).toContain(`/${locale}/blog/${slug}`);

    // Unpublished, it is gone for readers.
    await page.goto(`/${locale}/app/super-admin/blog`);
    await page.getByRole('link', { name: title, exact: true }).click();
    await page
      .getByRole('form', { name: t('blog.admin.publish') })
      .getByRole('button', { name: t('blog.admin.unpublish') })
      .click();
    await expect(
      page.getByRole('status').filter({ hasText: t('blog.admin.unpublishedNotice') }),
    ).toBeVisible();
    expect((await request.get(`/${locale}/blog/${slug}`)).status()).toBe(404);
  });

  test(`a cover photo over 2 MB is made smaller in the browser and uploads (${locale})`, async ({
    page,
    browser,
  }) => {
    // A 2400×1600 picture of random noise: far over 2 MB, as a camera or stock photo can be.
    const painter = await browser.newPage({ viewport: { width: 2400, height: 1600 } });
    await painter.setContent('<canvas id="c" width="2400" height="1600"></canvas>');
    await painter.evaluate(() => {
      const canvas = document.getElementById('c') as HTMLCanvasElement;
      const context = canvas.getContext('2d');
      if (context === null) return;
      const image = context.createImageData(2400, 1600);
      for (let i = 0; i < image.data.length; i++) image.data[i] = Math.floor(Math.random() * 256);
      context.putImageData(image, 0, 0);
    });
    const photo = await painter.screenshot();
    await painter.close();
    expect(photo.length).toBeGreaterThan(2 * 1024 * 1024);

    await makeSuperAdmin(await signUp(page, locale, uniqueEmail('editor')));
    await page.goto(`/${locale}/app/super-admin/blog`);
    const start = page.getByRole('form', { name: t('blog.admin.newPost') });
    await start.getByLabel(t('blog.admin.postTitle')).fill(`Cover ${randomUUID().slice(0, 8)}`);
    await start.getByRole('button', { name: t('blog.admin.create') }).click();
    const coverForm = page.getByRole('form', { name: t('blog.admin.cover') });
    await expect(coverForm).toBeVisible({ timeout: 15_000 });
    await coverForm
      .getByLabel(t('blog.admin.cover'))
      .setInputFiles({ name: 'big-photo.png', mimeType: 'image/png', buffer: photo });
    await coverForm.getByRole('button', { name: t('blog.admin.uploadCover') }).click();
    await expect(coverForm.getByRole('status')).toHaveText(t('blog.admin.coverSaved'), {
      timeout: 15_000,
    });
  });

  test(`a teacher cannot open the blog editor (${locale})`, async ({ page }) => {
    await signUp(page, locale, uniqueEmail('teacher'));
    const response = await page.goto(`/${locale}/app/super-admin/blog`);
    expect(response?.status()).toBe(404);
  });
}
