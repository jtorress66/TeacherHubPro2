import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { catalogs, createTranslator, locales } from '@thp/i18n';

test.describe('home page languages', () => {
  test('/es renders the Spanish title and html lang=es', async ({ page }) => {
    await page.goto('/es');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(catalogs.es.home.title);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });

  test('/en renders the English title and html lang=en', async ({ page }) => {
    await page.goto('/en');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(catalogs.en.home.title);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('the home page carries Bing Webmaster Tools’ ownership code, which / leads to', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('meta[name="msvalidate.01"]')).toHaveAttribute(
      'content',
      'BBD44B08BA0082D76BB72B4B11B0DE39',
    );
  });

  test('/ redirects to /en with no preferences', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/en$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(catalogs.en.home.title);
  });

  test('/?lang=es redirects to /es and remembers it: the next visit to / goes to /es', async ({
    page,
  }) => {
    await page.goto('/?lang=es');
    await expect(page).toHaveURL(/\/es$/);

    await page.goto('/');
    await expect(page).toHaveURL(/\/es$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(catalogs.es.home.title);
  });

  test('an old app address such as /dashboard still lands on the right page', async ({
    request,
    page,
  }) => {
    const moved = await request.get('/dashboard?lang=es', { maxRedirects: 0 });
    expect(moved.status()).toBe(308);
    expect(moved.headers().location).toMatch(/\/es\/app$/);

    await page.goto('/dashboard?lang=es');
    await expect(page).toHaveURL(/\/es\/login/);
  });

  test('the picture shows a teacher and what the app did, and says the people are AI-generated', async ({
    page,
  }) => {
    for (const locale of ['en', 'es'] as const) {
      const { positioning } = catalogs[locale];
      await page.goto(`/${locale}`);
      const scene = page.locator('#hero').getByRole('figure');
      const teacher = scene.getByRole('img', { name: positioning.sceneAlt });
      await expect(teacher).toBeVisible();
      await expect
        .poll(() => teacher.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
      await expect(scene.getByRole('listitem')).toHaveCount(4);
      for (const note of [
        positioning.scenePlan,
        positioning.scenePractice,
        positioning.sceneApproved,
        positioning.sceneFamily,
      ]) {
        await expect(scene.getByText(note)).toBeVisible();
      }
      await expect(scene.getByText(positioning.sceneNote)).toBeVisible();
    }
  });

  test('the picture’s notes never cover each other or leave the page, in any language or size', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [320, 768, 1024, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      for (const locale of locales) {
        await page.goto(`/${locale}`);
        const problems = await page.locator('.hero-note').evaluateAll((notes) => {
          const boxes = notes
            .map((note) => note.getBoundingClientRect())
            .filter((b) => b.width > 0);
          const out = boxes.filter((b) => b.left < 0 || b.right > window.innerWidth).length;
          const covered = boxes.filter((a, i) =>
            boxes.some(
              (b, j) =>
                j > i &&
                a.left < b.right &&
                b.left < a.right &&
                a.top < b.bottom &&
                b.top < a.bottom,
            ),
          ).length;
          return { shown: boxes.length, out, covered };
        });
        const shown = width < 896 ? 2 : 4;
        expect(problems, `${locale} ${String(width)}`).toEqual({ shown, out: 0, covered: 0 });
      }
    }
  });

  test('the language picker switches between /en and /es', async ({ page }) => {
    await page.goto('/en');
    const picker = page.getByRole('navigation', { name: catalogs.en.language.label });
    await expect(picker.getByRole('link')).toHaveCount(7);

    await picker.getByRole('link', { name: 'Español' }).click();
    await expect(page).toHaveURL(/\/es$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(catalogs.es.home.title);

    await page
      .getByRole('navigation', { name: catalogs.es.language.label })
      .getByRole('link', { name: 'English' })
      .click();
    await expect(page).toHaveURL(/\/en$/);
  });
});

for (const locale of ['en', 'es'] as const) {
  const text = catalogs[locale].marketing.home;
  const tools = catalogs[locale].connectedTools;

  test.describe(`home page showcase (${locale})`, () => {
    test.use({ reducedMotion: 'reduce' });

    test('the demo switches between the four jobs and responds to the teacher', async ({
      page,
    }) => {
      await page.goto(`/${locale}`);
      await page.getByRole('link', { name: text.seeItWork }).click();
      await expect(page).toHaveURL(/#demo$/);

      const demo = page.getByRole('region', { name: text.demoTitle });
      const panel = demo.getByRole('tabpanel');
      await expect(demo.getByRole('tab', { name: text.tabPrep })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(panel).toContainText(text.prepPrompt);
      await expect(panel).toContainText(text.prepDay3);
      await panel.getByRole('button', { name: text.prepApprove }).click();
      await expect(panel).toContainText(text.prepDone);
      await expect(panel.getByText(text.approved, { exact: true })).toHaveCount(4);

      await demo.getByRole('tab', { name: text.tabGrade }).click();
      await expect(demo.getByRole('heading', { name: text.gradeTitle })).toBeVisible();
      await panel.getByRole('button', { name: text.gradeChange.replace('{score}', '10') }).click();
      await expect(panel).toContainText(text.gradeChanged.replace('{score}', '10'));

      await demo.getByRole('tab', { name: text.tabGame }).press('ArrowRight');
      await expect(demo.getByRole('tab', { name: text.tabFamily })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(panel).toContainText(text.familyHidden);
      await demo.getByRole('tab', { name: text.tabGame }).click();
      await expect(panel).toContainText('482 913');
      await expect(panel).toContainText(text.gameTeam1);
    });

    test('the greeting changes to the language a visitor picks', async ({ page }) => {
      await page.goto(`/${locale}`);
      const band = page.getByRole('region', { name: text.languagesEyebrow });
      await expect(band).toContainText(text.hello);
      await band.getByRole('button', { name: 'Italiano' }).click();
      await expect(band).toContainText(catalogs.it.marketing.home.hello);
      await expect(band).toContainText(catalogs.it.marketing.home.sampleTitle);
      await expect(band.getByRole('button', { name: 'Italiano' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    test('every connected tool is listed as ready or on request, never "coming soon"', async ({
      page,
    }) => {
      await page.goto(`/${locale}`);
      const ready = page.getByRole('region', { name: text.toolsReady });
      const asked = page.getByRole('region', { name: tools.onRequest, exact: true });
      await expect(ready).toContainText(tools.tool.canva.name);
      await expect(ready).toContainText(tools.tool.classroom.name);
      for (const name of [tools.tool.teams.name, tools.tool.clever.name, 'Moodle', 'Canvas']) {
        await expect(asked).toContainText(name);
      }
      await expect(page.getByText(/coming soon|próximamente/iu)).toHaveCount(0);
    });

    test('the yearly plan shows its real saving and the trial facts sit under the hero', async ({
      page,
    }) => {
      await page.goto(`/${locale}`);
      await expect(page.getByTestId('plan-individual_yearly')).toContainText(
        text.save.replace('{percent}', '34'),
      );
      await expect(page.locator('.hero-facts')).toContainText(text.factNoCard);
      await expect(page.locator('.hero-facts')).toContainText(
        text.factTrial.replace('{days}', '7'),
      );
    });

    test('the hero says what TeacherHubPro is, and each of its six parts opens its page', async ({
      page,
    }) => {
      const t = createTranslator(locale);
      await page.goto(`/${locale}`);
      // Its name opens the supporting text, so no line above the headline repeats it.
      await expect(page.locator('#hero .m-position')).toHaveCount(0);
      await expect(page.locator('#hero')).toContainText(t('positioning.support'));
      const system = page.getByRole('region', { name: t('positioning.title') });
      await expect(system.getByRole('heading', { level: 3 })).toHaveCount(6);
      await expect(system.getByRole('link')).toHaveCount(6);
      await system.getByRole('link', { name: t('marketing.features.interventions.title') }).click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/features/interventions$`, 'u'));
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        t('marketing.features.interventions.title'),
      );
      await expect(page.getByText(t('positioning.interventionsTitle'))).toBeVisible();
    });

    test('the features come as three pillars, each with a real screen and its features', async ({
      page,
    }) => {
      const t = createTranslator(locale);
      await page.goto(`/${locale}`);
      for (const [id, title] of [
        ['plan', t('marketing.landing.pillarPlanTitle')],
        ['teach', t('marketing.landing.pillarTeachTitle')],
        ['grade', t('marketing.landing.pillarGradeTitle')],
      ] as const) {
        const pillar = page.getByTestId(`pillar-${id}`);
        await expect(pillar.getByRole('heading', { level: 3, name: title })).toBeVisible();
        await expect(pillar.locator('img')).toHaveAttribute('src', new RegExp(`^/tour/${locale}/`));
        await expect(pillar.getByRole('link')).toHaveCount(id === 'plan' ? 5 : 4);
      }
      await expect(
        page
          .getByTestId('pillar-plan')
          .getByRole('link', { name: t('marketing.feature.prep_agent.title') }),
      ).toHaveAttribute('href', `/${locale}/features/prep-agent`);
    });

    test('the yearly plan is the best value with its monthly cost; schools can ask for a pilot', async ({
      page,
    }) => {
      const t = createTranslator(locale);
      await page.goto(`/${locale}`);
      const yearly = page.getByTestId('plan-individual_yearly');
      await expect(yearly).toContainText(text.bestValue);
      await expect(yearly).toContainText(/6[.,]58/u);
      await expect(page.getByTestId('plan-district').getByRole('link')).toHaveText(
        t('marketing.landing.pilotCta'),
      );
      await page
        .getByTestId('plan-school')
        .getByRole('link', { name: t('marketing.landing.pilotCta') })
        .click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/contact[?]pilot=1$`, 'u'));
      await expect(page.getByLabel(t('marketing.contactPage.interest'))).toHaveValue('school');
      await expect(page.getByLabel(t('marketing.contactPage.message'))).toHaveValue(
        t('marketing.contactPage.pilotMessage'),
      );
    });

    test('teachers’ approved quotes appear with their names, marked when translated', async ({
      page,
    }) => {
      const t = createTranslator(locale);
      await page.goto(`/${locale}`);
      const section = page.getByRole('region', { name: t('marketing.landing.testimonialsTitle') });
      await expect(section.locator('blockquote')).toHaveCount(3);
      for (const name of ['Nancy F.', 'Omayra R.', 'Johana G.']) {
        await expect(section).toContainText(name);
      }
      await expect(section).toContainText(t('marketing.testimonials.nancy'));
      await expect(section).toContainText(t('marketing.testimonials.johana'));
      // English quotes are marked on the Spanish page, and Johana's Spanish one on the English page.
      await expect(section.getByText(t('marketing.landing.translatedNote'))).toHaveCount(
        locale === 'en' ? 0 : 2,
      );
      await expect(section.getByText(t('marketing.landing.translatedFromSpanish'))).toHaveCount(
        locale === 'en' ? 1 : 0,
      );
      expect(
        (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations,
      ).toEqual([]);
    });
  });
}

for (const locale of ['en', 'es'] as const) {
  test(`the home page and the AI page say the AI is backed by trusted sources (${locale})`, async ({
    page,
  }) => {
    const t = createTranslator(locale);
    await page.goto(`/${locale}`);
    // Among the first things a visitor sees: a badge above the headline and a checkmark under it.
    const hero = page.locator('#hero');
    await expect(hero.getByText(t('marketing.home.factSources'))).toBeVisible();
    const badge = hero.getByRole('link', { name: t('marketing.landing.sourcesTitle') });
    await expect(badge).toBeInViewport();
    await badge.click();
    await expect(page).toHaveURL(/#sources$/u);
    const section = page.getByRole('region', { name: t('marketing.landing.sourcesTitle') });
    await expect(section).toBeInViewport();
    for (const n of ['1', '2', '3'] as const) {
      await expect(
        section.getByRole('heading', { name: t(`marketing.landing.sources${n}Title`) }),
      ).toBeVisible();
    }
    await expect(page.getByText(t('marketing.landing.faq6Q'))).toBeVisible();

    await page.goto(`/${locale}/ai`);
    await expect(page.getByText(t('marketing.ai.principle5'))).toBeVisible();
  });
}
