import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, localeInfo, locales, type Locale } from '@thp/i18n';
import { makeSuperAdmin } from './database.ts';
import { signUp, structuredData, uniqueEmail } from './helpers.ts';

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations;

const coverPhoto = {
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
    await coverForm.getByLabel(t('blog.admin.cover')).setInputFiles(coverPhoto);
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
    // Following the blog starts on the page, not on the raw feed.
    const follow = page.getByRole('region', { name: t('blog.follow.title') });
    await expect(follow.getByRole('link', { name: t('blog.follow.feedly') })).toHaveAttribute(
      'href',
      new RegExp(`^https://feedly\\.com/i/subscription/feed%2F.+%2F${locale}%2Fblog%2Frss\\.xml$`),
    );
    await expect(follow.getByRole('link', { name: t('blog.follow.feed') })).toHaveAttribute(
      'href',
      new RegExp(`/${locale}/blog/rss\\.xml$`),
    );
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

  test(`a post without a photo gets a branded cover in its language; a photo replaces it until removed (${locale})`, async ({
    page,
    request,
  }) => {
    test.setTimeout(120_000);
    await makeSuperAdmin(await signUp(page, locale, uniqueEmail('editor')));
    const title = `Branded ${randomUUID().slice(0, 8)}`;
    await page.goto(`/${locale}/app/super-admin/blog`);
    const start = page.getByRole('form', { name: t('blog.admin.newPost') });
    await start.getByLabel(t('blog.admin.language')).selectOption(locale);
    await start.getByLabel(t('blog.admin.postTitle')).fill(title);
    await start.getByRole('button', { name: t('blog.admin.create') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title, { timeout: 15_000 });
    const postId = /\/blog\/([^/?]+)/u.exec(page.url())?.[1] ?? '';
    const branded = `/api/blog-cover/${postId}/${locale}`;

    // No photo: the editor shows the branded cover and says it is used.
    const coverSection = page.getByRole('region', { name: t('blog.admin.cover') });
    await expect(coverSection.getByText(t('blog.admin.brandedCover'))).toBeVisible();
    await expect(coverSection.locator('img')).toHaveAttribute('src', branded);
    const preview = await page.request.get(branded);
    expect(preview.status()).toBe(200);
    expect(preview.headers()['content-type']).toBe('image/png');
    // A draft's cover is for super admins only.
    expect((await request.get(branded)).status()).toBe(404);

    // Published without a photo or its description, readers and link previews get the branded cover.
    const write = page.getByRole('form', {
      name: t('blog.admin.write', { language: localeInfo[locale].nativeName }),
    });
    await write
      .getByLabel(t('blog.admin.description'))
      .fill('How to plan a week of lessons around the standards, one day at a time.');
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
    const cover = await request.get(branded);
    expect(cover.status()).toBe(200);
    expect(cover.headers()['content-type']).toBe('image/png');
    expect((await request.get(`/api/blog-cover/${postId}/${other}`)).status()).toBe(404);
    const reader = await page.context().browser()?.newPage();
    if (reader === undefined) throw new Error('no browser');
    await reader.goto(`/${locale}/blog/${slug}`);
    await expect(reader.locator('img.blog-cover')).toHaveAttribute('src', branded);
    await expect(reader.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      new RegExp(`${branded}$`),
    );
    await reader.close();

    // A photo replaces it, and removing the photo brings it back.
    const coverForm = page.getByRole('form', { name: t('blog.admin.cover') });
    await coverForm.getByLabel(t('blog.admin.cover')).setInputFiles(coverPhoto);
    await coverForm.getByRole('button', { name: t('blog.admin.uploadCover') }).click();
    await expect(coverForm.getByRole('status')).toHaveText(t('blog.admin.coverSaved'));
    await expect(coverSection.getByText(t('blog.admin.brandedCover'))).toBeHidden();
    await expect(coverSection.locator('img')).toHaveAttribute('src', `/api/blog-cover/${postId}`);

    // The photo's credit shows under it for readers, with its link, in the reader's language
    // whatever language it was typed in.
    // A fresh editor, so the "saved" notice below is this save's and not the first one's.
    await page.reload();
    await expect(write.getByRole('status')).toHaveCount(0);
    await write.getByLabel(t('blog.admin.coverAlt')).fill('A classroom with desks');
    await write
      .getByLabel(t('blog.admin.imageCredit'))
      .fill('Imagen por Ana en [Pixabay](https://pixabay.com)');
    await write.getByRole('button', { name: t('blog.admin.save') }).click();
    await expect(write.getByRole('status')).toHaveText(t('blog.admin.saved'));
    const credited = await page.context().browser()?.newPage();
    if (credited === undefined) throw new Error('no browser');
    await credited.goto(`/${locale}/blog/${slug}`);
    await expect(credited.locator('.blog-credit')).toHaveText(
      t('blog.credit.image', { credit: 'Ana · Pixabay' }),
    );
    await expect(credited.getByRole('link', { name: 'Pixabay' })).toHaveAttribute(
      'href',
      'https://pixabay.com',
    );
    await credited.close();

    const remove = page.getByRole('form', { name: t('blog.admin.removeCover') });
    await remove.getByRole('button', { name: t('blog.admin.removeCover') }).click();
    await expect(remove.getByRole('status')).toHaveText(t('blog.admin.coverRemoved'));
    await expect(coverSection.getByText(t('blog.admin.brandedCover'))).toBeVisible();
    await expect(remove.getByRole('button')).toHaveCount(0);
    expect((await request.get(`/api/blog-cover/${postId}`)).status()).toBe(404);
  });

  test(`a teacher cannot open the blog editor (${locale})`, async ({ page }) => {
    await signUp(page, locale, uniqueEmail('teacher'));
    const response = await page.goto(`/${locale}/app/super-admin/blog`);
    expect(response?.status()).toBe(404);
  });
}

for (const locale of locales) {
  const t = createTranslator(locale);

  test(`the blog opens with its photo and its words as real text (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}/blog`);
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toHaveText(
      `${t('blog.headerKicker')} ${t('blog.headerTitle')} ${t('blog.headerAccent')}`,
    );
    await expect(page.getByText(t('blog.intro'), { exact: true })).toBeVisible();
    const photo = page.locator('img[src="/brand/blog-header.webp"]');
    await expect
      .poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth))
      .toBe(1672);
    // On a phone the words fit and the page never scrolls sideways.
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
      const box = await heading.boundingBox();
      expect(box === null ? width + 1 : box.x + box.width).toBeLessThanOrEqual(width);
    }
    expect(await axe(page)).toEqual([]);
  });
}
