import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createTranslator } from '@thp/i18n';
import { featurePage, featurePoints, featureQuestions } from '../src/server/feature-pages.ts';
import { featureSlugs } from '../src/server/marketing-pages.ts';

// The demo video's poster and screenshots load lazily; these checks need them still.
test.use({ reducedMotion: 'reduce' });

for (const locale of ['en', 'es'] as const) {
  const t = createTranslator(locale);

  test(`a feature on the home page opens its own complete page (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await page
      .getByTestId('pillar-plan')
      .getByRole('link', { name: t('marketing.feature.prep_agent.title') })
      .click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/features/prep-agent$`, 'u'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t('marketing.features.prep-agent.title'),
    );
    // The narrated video, the screens step by step, the points, the questions and what's next.
    await expect(page.locator('video')).toHaveCount(1);
    const how = page.getByRole('region', { name: t('marketing.featuresPage.howTitle') });
    await expect(how.getByRole('img')).toHaveCount(featurePage('prep-agent').steps.length);
    await expect(how.getByText(t('demo.steps.prepReview.text'))).toBeVisible();
    const points = page.getByRole('region', { name: t('marketing.featuresPage.pointsTitle') });
    for (const n of featurePoints) {
      await expect(points.getByText(t(`marketing.features.prep-agent.p${n}Title`))).toBeVisible();
    }
    const faq = page.getByRole('region', { name: t('marketing.featuresPage.faqTitle') });
    for (const n of featureQuestions) {
      await expect(faq.getByText(t(`marketing.features.prep-agent.faq${n}Q`))).toBeVisible();
    }
    const related = page.getByRole('region', { name: t('marketing.featuresPage.relatedTitle') });
    await expect(related.getByRole('link')).toHaveCount(3);
    await related.getByRole('link', { name: t('marketing.features.family-portal.title') }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/features/family-portal$`, 'u'));
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations,
    ).toEqual([]);
  });

  test(`every feature page shows its video and real screens (${locale})`, async ({ page }) => {
    for (const slug of featureSlugs) {
      await page.goto(`/${locale}/features/${slug}`);
      await expect(page.getByRole('heading', { level: 1 }), slug).toHaveText(
        t(featurePage(slug).headline ?? `marketing.features.${slug}.title`),
      );
      await expect(page.locator('video'), slug).toHaveCount(featurePage(slug).chapters.length);
      const how = page.getByRole('region', { name: t('marketing.featuresPage.howTitle') });
      await expect(how.getByRole('img'), slug).toHaveCount(featurePage(slug).steps.length);
    }
  });
}
