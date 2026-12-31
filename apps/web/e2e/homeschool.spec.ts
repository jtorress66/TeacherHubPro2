import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createTranslator, locales } from '@thp/i18n';
import { homeRecords, homeWeek } from '../src/server/home-learning.ts';
import { homeschoolPosts } from './database.ts';

// These tests publish the same posts, so they run one after another.
test.describe.configure({ mode: 'serial' });

const posts = [
  { kind: 'resource', slug: 'homeschool-weekly-schedule-template-printable' },
  {
    kind: 'article',
    slug: 'homeschooling-several-ages-at-once-how-to-plan-lessons-for-every-child-without',
  },
] as const;

test.beforeAll(async () => {
  await homeschoolPosts(posts, { en: 'Teaching at home', es: 'Enseñar en casa' });
});

test.afterAll(async () => {
  await homeschoolPosts(posts, {});
});

for (const locale of ['en', 'es'] as const) {
  const t = createTranslator(locale);

  test(`a homeschool parent sees their own week, records and reading (${locale})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/${locale}/use-cases/homeschool`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('homeLearning.headline'));
    // Three family pictures, each saying that AI made it.
    for (const alt of ['familyAlt', 'paceAlt', 'recordsAlt'] as const) {
      await expect(page.getByRole('img', { name: t(`homeLearning.${alt}`) })).toBeVisible();
    }
    await expect(page.getByText(t('positioning.sceneNote'))).toHaveCount(3);

    // Another day shows what each child learns then.
    const { days, children } = homeWeek(locale);
    const week = page.getByRole('region', { name: t('homeLearning.weekTitle') });
    await week.getByRole('tab', { name: days[2]?.label ?? '' }).click();
    for (const [index, child] of children.entries()) {
      const plan = week.getByRole('region', { name: child.name });
      for (const lesson of days[2]?.children[index]?.lessons ?? []) {
        await expect(plan).toContainText(lesson.title);
      }
      await expect(plan).toContainText(child.progress);
    }
    await page.keyboard.press('ArrowRight');
    await expect(week.getByRole('tab', { name: days[3]?.label ?? '' })).toBeFocused();

    const records = page.getByRole('region', { name: t('homeLearning.recordsTitle') });
    for (const { alt } of homeRecords) {
      await expect(records.getByRole('img', { name: t(alt) })).toBeVisible();
    }

    const reading = page.getByRole('region', { name: t('homeLearning.readTitle') });
    await expect(reading.getByRole('listitem').first()).toContainText(t('homeLearning.printable'));
    await expect(reading).not.toContainText(t('homeLearning.inEnglish'));
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations,
    ).toEqual([]);
    const title = locale === 'es' ? 'Enseñar en casa' : 'Teaching at home';
    await reading.getByRole('link', { name: `${title} (resource)` }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/resources/`, 'u'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${title} (resource)`);
  });
}

test('a language without homeschool posts offers the English ones and says so', async ({
  page,
}) => {
  const t = createTranslator('de');
  await page.goto('/de/use-cases/homeschool');
  const reading = page.getByRole('region', { name: t('homeLearning.readTitle') });
  await expect(reading).toContainText(t('homeLearning.inEnglish'));
  await expect(reading.getByRole('link', { name: 'Teaching at home (article)' })).toHaveAttribute(
    'href',
    `/en/blog/${posts[1].slug}`,
  );
});

test('the homeschool page fits a small phone in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const locale of locales) {
    await page.goto(`/${locale}/use-cases/homeschool`);
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(over, locale).toBeLessThanOrEqual(0);
  }
});
