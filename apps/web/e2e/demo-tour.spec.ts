import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { filmedChapters, tourChapters, tourSteps } from '../src/server/demo-tour.ts';
import { demoVideo } from '../src/server/demo-videos.ts';
import { socialLinks } from '../src/server/social-links.ts';
import { structuredData } from './helpers.ts';

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`a visitor takes the product tour from the home page, step by step (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);
    await page.getByRole('link', { name: t('marketing.home.fullTour') }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/demo$`, 'u'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('demo.title'));

    // Every chapter is listed and reachable from the contents.
    const contents = page.getByRole('navigation', { name: t('demo.contents') });
    await expect(contents.getByRole('link')).toHaveCount(tourChapters.length);
    await contents.getByRole('link', { name: t('demo.chapters.live.title') }).click();
    await expect(page).toHaveURL(/#live$/u);
    // Each video carries its details for search engines, so it can be listed as a video.
    const videos = (await structuredData(page)).filter((item) => item['@type'] === 'VideoObject');
    // The overview, the full tour and one for each filmed chapter.
    expect(videos).toHaveLength(filmedChapters.length + 2);
    expect(videos[0]).toMatchObject({
      '@type': 'VideoObject',
      name: t('demo.video.introTitle'),
      inLanguage: locale,
    });
    const live = page.getByRole('region', { name: t('demo.chapters.live.title') });
    await expect(live.getByRole('heading', { level: 3 })).toHaveCount(
      tourSteps.filter((s) => s.chapter === 'live').length,
    );

    // Each step shows its screenshot, taken in the page's language.
    const reveal = live.getByRole('img', { name: t('demo.steps.liveReveal.alt') });
    await reveal.scrollIntoViewIfNeeded();
    await expect(reveal).toHaveAttribute('src', `/tour/${locale}/liveReveal.jpg`);
    await expect
      .poll(() => reveal.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);

    // Courses has its own chapter: a computer's screens and a student's phone.
    await contents
      .getByRole('link', { name: t('demo.chapters.courses.title'), exact: true })
      .click();
    const courses = page.getByRole('region', {
      name: t('demo.chapters.courses.title'),
      exact: true,
    });
    await expect(courses.getByRole('heading', { level: 3 })).toHaveCount(3);
    for (const step of ['courseOutline', 'courseLesson', 'courseStudent'] as const) {
      const screen = courses.getByRole('img', { name: t(`demo.steps.${step}.alt`) });
      await screen.scrollIntoViewIfNeeded();
      await expect
        .poll(() => screen.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    }

    const violations = (
      await new AxeBuilder({ page }).include('main').withTags(['wcag2a', 'wcag2aa']).analyze()
    ).violations;
    expect(violations).toEqual([]);
  });

  test(`the narrated videos play with captions where the language has them (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/demo`);
    const overview = demoVideo(locale, 'overview');
    const players = page.locator('video');
    if (overview === null) {
      // Until a language's videos are published, its tour shows the screenshots only.
      await expect(players).toHaveCount(0);
      return;
    }
    await expect(players).toHaveCount(filmedChapters.length + 2);
    const label = t('demo.player.label', { title: t('demo.video.introTitle') });
    const player = page.getByRole('group', { name: label }).locator('video');
    await expect(player).toHaveAttribute('poster', overview.poster);
    await expect(player).toHaveAttribute('preload', 'none');
    await expect(player.locator('source')).toHaveAttribute('src', overview.src);
    const captions = player.locator('track');
    await expect(captions).toHaveAttribute('src', overview.captions);
    await expect(captions).toHaveAttribute('srclang', locale);
    // Captions are there for whoever turns them on (CC), but start off.
    await expect(captions).not.toHaveAttribute('default');
    const live = page.getByRole('region', { name: t('demo.chapters.live.title') });
    await expect(
      live.getByRole('group', {
        name: t('demo.player.label', { title: t('demo.chapters.live.title') }),
      }),
    ).toHaveCount(1);
  });

  test(`the tour and the footer link TeacherHubPro's YouTube and LinkedIn (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/demo`);
    const more = page.getByRole('main').getByRole('link', { name: t('demo.youtube') });
    await expect(more).toHaveAttribute('href', socialLinks.youtube);
    const footer = page.getByRole('contentinfo');
    // Easy to spot: a visible "Follow" line over named buttons, not bare icons.
    await expect(footer.getByText(t('marketing.footer.follow'), { exact: true })).toBeVisible();
    const follow = footer.getByRole('list', { name: t('marketing.footer.follow') });
    const linkedin = follow.getByRole('link', { name: t('marketing.footer.linkedin') });
    await expect(linkedin).toHaveAttribute('href', socialLinks.linkedin);
    await expect(linkedin).toHaveText('LinkedIn');
    const youtube = follow.getByRole('link', { name: t('marketing.footer.youtube') });
    await expect(youtube).toHaveAttribute('href', socialLinks.youtube);
    await expect(youtube).toHaveText('YouTube');
    // They open in a new tab, without giving the other site a handle on this one.
    await expect(youtube).toHaveAttribute('target', '_blank');
    await expect(youtube).toHaveAttribute('rel', 'noopener noreferrer');
    // Every page of the public site has them.
    await page.goto(`/${locale}/pricing`);
    await expect(
      page.getByRole('contentinfo').getByRole('link', { name: t('marketing.footer.linkedin') }),
    ).toBeVisible();
  });

  test(`the site menu leads to the tour (${locale})`, async ({ page }) => {
    await page.goto(`/${locale}/pricing`);
    const nav = page.getByRole('navigation', { name: t('marketing.nav.label') });
    await nav.getByRole('link', { name: t('marketing.nav.demo') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('demo.title'));
  });
}
