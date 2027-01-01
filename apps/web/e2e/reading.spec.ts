import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, locales } from '@thp/i18n';
import { freeToolSlugs } from '../src/server/marketing-pages.ts';
import { homeschoolPosts } from './database.ts';

const accessible = async (page: Page) => {
  expect(
    (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations,
  ).toEqual([]);
};

const article = 'how-to-grade-student-work-faster-with-ai-grading-and-still-give-meaningful';
const printable = 'writing-rubric-template-for-grading-essays-and-projects-printable';
const homePrintable = 'homeschool-software-checklist-e2e';
const posts = [
  { kind: 'article', slug: article, category: 'grading', author: 'Juan Torres' },
  { kind: 'resource', slug: printable, category: 'grading' },
  { kind: 'resource', slug: homePrintable, category: 'homeschooling' },
] as const;
const titles = { en: 'Grading with care', es: 'Calificar con cuidado' } as const;

test.beforeAll(async () => {
  await homeschoolPosts(posts, titles);
});
test.afterAll(async () => {
  await homeschoolPosts(posts, {});
});

for (const locale of ['en', 'es'] as const) {
  const t = createTranslator(locale);
  const at = (slug: string) => (locale === 'en' ? slug : `${locale}-${slug}`);

  test(`an article leads to a printable, its sources and its author (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/blog/${at(article)}`);
    const sources = page.getByRole('region', { name: t('reading.sourcesTitle') });
    await expect(sources.getByRole('link', { name: 'The Power of Feedback' })).toHaveAttribute(
      'href',
      'https://doi.org/10.3102/003465430298487',
    );
    const author = page.getByRole('region', { name: t('reading.authorTitle') });
    await expect(author.getByRole('link', { name: t('reading.authorLink') })).toHaveAttribute(
      'href',
      `/${locale}/about`,
    );
    await accessible(page);
    await page
      .getByRole('region', { name: t('reading.printTitle') })
      .getByRole('link', { name: `${titles[locale]} (resource)` })
      .click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/resources/${at(printable)}$`, 'u'));
    await expect(page.getByRole('button', { name: t('blog.resources.print') })).toBeVisible();
  });

  test(`free resources are kept by topic, with no sign-up (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}/resources`);
    await expect(page.getByText(t('reading.freeNote'))).toBeVisible();
    await page
      .getByRole('navigation', { name: t('reading.topicsLabel') })
      .getByRole('link', { name: t('blog.categories.homeschooling') })
      .click();
    await expect(page).toHaveURL(/#homeschooling$/u);
    const topic = page.getByRole('region', { name: t('blog.categories.homeschooling') });
    await expect(topic).toBeInViewport();
    await expect(
      topic.locator(`a[href="/${locale}/resources/${at(homePrintable)}"]`),
    ).toBeVisible();
    await accessible(page);
  });

  test(`the blog leads to the free pages and invites educators (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}/blog`);
    await expect(page.getByRole('link', { name: `${titles[locale]} (article)` })).toHaveCount(1);
    const topics = page.getByRole('navigation', { name: t('blog.topics') });
    await expect(
      topics.getByRole('link', { name: t('blog.categories.homeschooling') }),
    ).toHaveAttribute('href', `/${locale}/blog/topic/homeschooling`);
    const invite = page.getByRole('region', { name: t('reading.inviteTitle') });
    await expect(invite.getByRole('link', { name: t('reading.inviteCta') })).toHaveAttribute(
      'href',
      `/${locale}/contact`,
    );
    await accessible(page);
    await page.getByRole('link', { name: t('reading.bandTools') }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/free-tools$`, 'u'));
    const pictures = page.locator('.tool-cards img');
    await expect(pictures).toHaveCount(freeToolSlugs.length);
    for (const picture of await pictures.all()) {
      await expect
        .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
        .toBeGreaterThan(0);
    }
    await accessible(page);
  });
}

test('the blog, resources and tools fit a small phone in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const locale of locales) {
    for (const path of ['blog', 'resources', 'free-tools']) {
      await page.goto(`/${locale}/${path}`);
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(over, `${locale} ${path}`).toBeLessThanOrEqual(0);
    }
  }
});
