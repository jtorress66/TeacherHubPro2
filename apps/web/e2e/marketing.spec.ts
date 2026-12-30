import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createTranslator, type Locale } from '@thp/i18n';
import { demoVideo } from '../src/server/demo-videos.ts';
import { caseStudyPath, whitePaperPath } from '../src/server/marketing-pages.ts';
import { socialLinks } from '../src/server/social-links.ts';
import { makeSuperAdmin } from './database.ts';
import { signUp, structuredData, uniqueEmail } from './helpers.ts';

// The hero drawing fades in; its own test checks the motion, so these checks run with it still.
test.use({ reducedMotion: 'reduce' });

const axe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations;

const questions: Readonly<Record<Locale, { price: string; bot: string; ai: string }>> = {
  en: { price: 'How much is it?', bot: 'Are you a bot?', ai: 'AI assistant' },
  es: { price: '¿Cuánto cuesta?', bot: '¿Eres un robot?', ai: 'asistente de IA' },
} as Record<Locale, { price: string; bot: string; ai: string }>;

test.describe('search engines', () => {
  test('robots.txt keeps crawlers out of the app, and the sitemap lists every language', async ({
    request,
  }) => {
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toContain('Disallow: /*/app');
    expect(robots).toContain('Sitemap:');
    const llms = await request.get('/llms.txt');
    expect(llms.headers()['content-type']).toContain('text/plain');
    expect(await llms.text()).toContain('Google Classroom');
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain('/es/pricing');
    expect(sitemap).toContain('/en/features/gradebook');
  });

  test('sign-in pages stay out of search results; the public site does not', async ({ page }) => {
    for (const path of ['/en/login', '/es/signup', '/es/forgot-password']) {
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute(
        'content',
        /noindex/u,
      );
    }
    await page.goto('/en/pricing');
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });
});

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  const t = createTranslator(locale);

  test(`the home page plays the two-minute overview in its language, with a script (${locale})`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);
    const section = page.getByRole('region', { name: t('marketing.video.title') });
    await expect(section.getByRole('heading', { level: 2 })).toHaveText(t('marketing.video.title'));
    // The same narrated overview as /demo and YouTube, in the visitor's own language.
    const overview = demoVideo(locale, 'overview');
    if (overview === null) throw new Error(`no overview video for ${locale}`);
    const video = section.locator('video');
    await expect(video).toHaveAttribute('poster', overview.poster);
    await expect(video.locator('source')).toHaveAttribute('src', overview.src);
    // The site's own player, not the browser's controls.
    await expect(video).not.toHaveAttribute('controls');
    await expect(section.getByRole('button', { name: t('demo.player.playVideo') })).toBeVisible();
    await expect(video).toHaveAttribute('preload', 'none');
    await expect(video).not.toHaveAttribute('autoplay');
    await expect(video).not.toHaveAttribute('loop');
    expect(
      await video.evaluate((element) => element instanceof HTMLVideoElement && element.paused),
    ).toBe(true);
    const track = video.locator('track[kind="captions"]');
    await expect(track).toHaveAttribute('src', overview.captions);
    await expect(track).toHaveAttribute('srclang', locale);
    await expect(section).toContainText(t('marketing.video.note'));

    const script = section.locator('details');
    await script.getByText(t('marketing.video.scriptTitle')).click();
    await expect(script.getByText(t('demo.story.nightSay'))).toBeVisible();
    await expect(script.getByText(t('demo.story.prepSay'))).toBeVisible();

    await expect(section.getByRole('link', { name: t('demo.youtube') })).toHaveAttribute(
      'href',
      socialLinks.youtube,
    );
    expect(await axe(page)).toEqual([]);
  });

  test(`the public site: landing, pages, contact, chatbot and leads (${locale})`, async ({
    page,
    browser,
  }) => {
    test.setTimeout(120_000);
    const stamp = `${locale}${String(Date.now())}`;

    // Landing: the hero, every section, real prices and search metadata.
    await page.goto(`/${locale}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('home.title'));
    for (const heading of [
      'marketing.landing.featuresTitle',
      'marketing.landing.howTitle',
      'marketing.landing.whoTitle',
      'marketing.landing.trustTitle',
      'marketing.landing.pricingTitle',
      'marketing.landing.faqTitle',
      'marketing.landing.ctaTitle',
    ] as const) {
      await expect(page.getByRole('heading', { level: 2, name: t(heading) })).toBeVisible();
    }
    await expect(page.getByTestId('plan-individual_monthly')).toContainText(/9[.,]99/u);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      new RegExp(`/${locale}$`),
    );
    // Every language version is named, so search engines show each searcher their own.
    for (const language of ['en', 'es', 'fr', 'pt', 'de', 'it', 'zh-Hans', 'x-default']) {
      await expect(page.locator(`link[rel="alternate"][hreflang="${language}"]`)).toHaveCount(1);
    }
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      t('marketing.landing.metaDescription'),
    );
    expect(await axe(page)).toEqual([]);
    const facts = (await structuredData(page)).find(
      (item) => item['@type'] === 'SoftwareApplication',
    );
    expect(facts).toMatchObject({
      '@type': 'SoftwareApplication',
      featureList: expect.arrayContaining([t('marketing.included.google')]),
    });

    // Navigation: features, a feature page, a use case, pricing and a legal page.
    const nav = page.getByRole('navigation', { name: t('marketing.nav.label') });
    await nav.getByRole('link', { name: t('marketing.nav.features') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t('marketing.featuresPage.title'),
    );
    const included = page.getByRole('region', { name: t('marketing.included.title') });
    await expect(included.getByRole('listitem')).toHaveCount(24);
    await expect(included).toContainText(t('marketing.included.prepAgent'));
    await expect(included).toContainText(t('marketing.included.canva'));
    await expect(included).toContainText(t('marketing.included.microsoft'));
    await expect(included).toContainText(t('marketing.included.teams'));
    await page
      .getByRole('link', { name: t('marketing.features.gradebook.title'), exact: true })
      .first()
      .click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t('marketing.features.gradebook.title'),
    );
    const featureFaq = page.getByRole('region', { name: t('marketing.featuresPage.faqTitle') });
    await featureFaq.getByText(t('marketing.features.gradebook.faq2Q')).click();
    await expect(featureFaq.getByText(t('marketing.features.gradebook.faq2A'))).toBeVisible();
    await page.goto(`/${locale}/integrations`);
    const tool = (name: string) => page.getByRole('region', { name, exact: true });
    await expect(tool(t('connectedTools.tool.canva.name'))).toBeVisible();
    await expect(tool(t('connectedTools.tool.onedrive.name'))).toBeVisible();
    const teamsCard = tool(t('connectedTools.tool.teams.name'));
    await expect(teamsCard).toContainText(t('connectedTools.onRequest'));
    await expect(
      teamsCard.getByRole('link', {
        name: t('connectedTools.askAbout', { tool: t('connectedTools.tool.teams.name') }),
      }),
    ).toHaveAttribute('href', `/${locale}/contact?tool=teams`);
    await page
      .getByRole('navigation', { name: t('connectedTools.filter') })
      .getByRole('link', { name: t('connectedTools.group.schoolSystems') })
      .click();
    await expect(tool('Canvas')).toContainText(t('connectedTools.onRequest'));
    await expect(tool('Moodle')).toContainText(t('connectedTools.onRequest'));
    await expect(
      tool('Moodle').getByRole('link', { name: t('connectedTools.askAbout', { tool: 'Moodle' }) }),
    ).toHaveAttribute('href', `/${locale}/contact?tool=moodle`);
    await expect(tool(t('connectedTools.tool.clever.name'))).toContainText(
      t('connectedTools.onRequest'),
    );
    await expect(tool(t('connectedTools.tool.classlink.name'))).toContainText(
      t('connectedTools.onRequest'),
    );
    await expect(
      tool('ClassLink').getByRole('link', {
        name: t('connectedTools.askAbout', { tool: 'ClassLink' }),
      }),
    ).toHaveAttribute('href', `/${locale}/contact?tool=classlink`);
    await expect(tool(t('connectedTools.tool.tuition.name'))).toContainText(
      t('connectedTools.onRequest'),
    );
    await expect(
      tool(t('connectedTools.tool.tuition.name')).getByRole('link', {
        name: t('connectedTools.askAbout', { tool: t('connectedTools.tool.tuition.name') }),
      }),
    ).toHaveAttribute('href', `/${locale}/contact?tool=tuition`);
    await expect(tool(t('connectedTools.tool.canva.name'))).toHaveCount(0);
    await page.goto(`/${locale}/use-cases/schools`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      t('marketing.useCases.schools.title'),
    );
    await expect(
      page.getByRole('region', { name: t('marketing.useCasesPage.faqTitle') }),
    ).toContainText(t('marketing.useCases.schools.faq3Q'));
    // Homeschool families see how a course works, with its real screens.
    await page.goto(`/${locale}/use-cases/homeschool`);
    await expect(
      page.getByRole('heading', { name: t('marketing.homeCourses.cardTitle'), exact: true }),
    ).toBeVisible();
    const courses = page.getByRole('region', { name: t('marketing.homeCourses.title') });
    await expect(courses.getByRole('img')).toHaveCount(3);
    await expect(
      page.getByRole('region', { name: t('marketing.useCasesPage.faqTitle') }),
    ).toContainText(t('marketing.homeCourses.faqQ'));
    expect(await axe(page)).toEqual([]);
    await expect(courses.getByRole('link').last()).toHaveAttribute(
      'href',
      `/${locale}/demo#courses`,
    );
    await page.goto(`/${locale}/use-cases`);
    await expect(
      page.getByRole('region', { name: t('marketing.useCasesPage.faqTitle') }),
    ).toContainText(t('marketing.useCasesPage.faq1Q'));
    await page.goto(`/${locale}/enterprise`);
    await expect(
      page.getByRole('region', { name: t('marketing.enterprisePage.faqTitle') }),
    ).toContainText(t('marketing.enterprisePage.faq3Q'));
    await nav.getByRole('link', { name: t('marketing.nav.pricing') }).click();
    await expect(page.getByTestId('plan-individual_yearly')).toContainText('79');
    await expect(page.getByTestId('plan-school')).toContainText(
      t('marketing.pricingPage.minimum', { count: 10 }),
    );
    await expect(
      page.getByRole('region', { name: t('marketing.pricingPage.faqTitle') }),
    ).toContainText(t('marketing.pricingPage.faq6Q'));
    expect(await axe(page)).toEqual([]);
    await page.getByRole('link', { name: t('legal.privacy.title') }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('legal.privacy.title'));
    expect(await axe(page)).toEqual([]);
    await expect(page.getByText('privacy@teacherhubpro.com').first()).toBeVisible();
    // The schools' privacy details live in the same page; the short-lived address leads to it.
    await page.goto(`/${locale}/school-privacy`);
    await expect(page).toHaveURL(new RegExp(`/${locale}/privacy$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t('legal.privacy.title'));

    // The contact form becomes a lead.
    await nav.getByRole('link', { name: t('marketing.nav.contact') }).click();
    const contact = page.getByRole('form', { name: t('marketing.contactPage.title') });
    await contact.getByLabel(t('marketing.contactPage.name')).fill(`Pat ${stamp}`);
    await contact.getByLabel(t('marketing.contactPage.email')).fill(`pat.${stamp}@school.edu`);
    await contact.getByLabel(t('marketing.contactPage.role')).selectOption('principal');
    await contact.getByLabel(t('marketing.contactPage.interest')).selectOption('demo');
    await contact.getByLabel(t('marketing.contactPage.message')).fill('A demo for 30 teachers.');
    await contact.getByRole('button', { name: t('marketing.contactPage.send') }).click();
    await expect(page.getByRole('status')).toHaveText(t('marketing.contactPage.sent'));

    // The chatbot says it is an AI, quotes real prices, then takes the visitor's details.
    await page.goto(`/${locale}/pricing`);
    await page.getByRole('button', { name: t('marketing.chat.open') }).click();
    const chat = page.getByRole('region', { name: t('marketing.chat.title') });
    await expect(chat).toContainText(t('marketing.chat.intro'));
    await chat.getByRole('button', { name: t('marketing.roles.teacher') }).click();
    await chat.getByRole('button', { name: t('marketing.interests.pricing') }).click();
    const input = chat.getByLabel(t('marketing.chat.placeholder'));
    await input.fill(questions[locale].price);
    await chat.getByRole('button', { name: t('marketing.chat.send') }).click();
    await expect(chat.locator('.m-chat-ed').first()).toContainText(/9[.,]99/u, { timeout: 30_000 });
    await input.fill(questions[locale].bot);
    await chat.getByRole('button', { name: t('marketing.chat.send') }).click();
    await expect(chat.locator('.m-chat-ed').nth(1)).toContainText(questions[locale].ai, {
      timeout: 30_000,
    });
    const lead = chat.getByRole('form', { name: t('marketing.chat.leadOpen') });
    await lead.getByLabel(t('marketing.contactPage.name')).fill(`Chat ${stamp}`);
    await lead.getByLabel(t('marketing.contactPage.email')).fill(`chat.${stamp}@school.edu`);
    await lead.getByRole('button', { name: t('marketing.contactPage.send') }).click();
    await expect(chat.getByRole('status')).toHaveText(t('marketing.chat.leadSent'));
    expect(await axe(page)).toEqual([]);

    // A super admin sees both leads.
    const admin = await (await browser.newContext()).newPage();
    const rootEmail = await signUp(admin, locale, uniqueEmail('root'));
    await makeSuperAdmin(rootEmail);
    await admin.goto(`/${locale}/app/super-admin/leads?q=${stamp}`);
    const leads = admin.getByRole('list', { name: t('marketing.leads.title') });
    await expect(leads.getByRole('listitem')).toHaveCount(2);
    await expect(leads).toContainText(`pat.${stamp}@school.edu`);
    await expect(leads).toContainText(`chat.${stamp}@school.edu`);
    await expect(leads).toContainText(t('marketing.leads.score_high'));

    // A teacher who makes an account is a lead too, marked as a sign-up.
    await admin.goto(
      `/${locale}/app/super-admin/leads?q=${encodeURIComponent(rootEmail)}&source=signup`,
    );
    await expect(leads.getByRole('listitem')).toHaveCount(1);
    await expect(leads).toContainText(rootEmail);
    await expect(leads).toContainText(t('marketing.leads.source_signup'));
  });

  test(`the accessibility report (VPAT) is one click from the footer and the trust center (${locale})`, async ({
    page,
  }) => {
    const report = t('legal.accessibility.reportShort');
    const opensReport = async () => {
      await expect(page).toHaveURL(new RegExp(`/${locale}/accessibility-report$`));
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        'TeacherHubPro accessibility conformance report',
      );
    };

    await page.goto(`/${locale}`);
    await page
      .getByRole('navigation', { name: t('marketing.footer.legal') })
      .getByRole('link', { name: report })
      .click();
    await opensReport();
    // The page speaks to schools, not to us, and no table has an empty header row.
    await expect(page.getByText('Keep it true')).toHaveCount(0);
    await expect(page.getByText('Product:')).toBeVisible();
    await expect(page.getByRole('columnheader').filter({ hasText: /^\s*$/u })).toHaveCount(0);

    await page.goto(`/${locale}/trust`);
    // The white paper for schools is a tagged PDF on the site, linked from the trust center.
    const paper = page
      .getByRole('main')
      .getByRole('link', { name: t('legal.trust.whitePaperLink') });
    await expect(paper).toHaveAttribute('href', whitePaperPath);
    // It and the teachers' case study (evidence for directories) are served as real PDFs.
    for (const path of [whitePaperPath, caseStudyPath]) {
      const pdf = await page.request.get(path);
      expect(pdf.headers()['content-type'], path).toBe('application/pdf');
      expect((await pdf.body()).subarray(0, 5).toString(), path).toBe('%PDF-');
    }

    await page
      .getByRole('main')
      .getByRole('link', { name: t('legal.accessibility.reportLink') })
      .click();
    await opensReport();
  });

  test(`the free tools, blog and resources lists answer common questions (${locale})`, async ({
    page,
  }) => {
    const t = createTranslator(locale);
    const pages = [
      { path: 'free-tools', title: 'marketing.freeTools.faqTitle', q: 'marketing.freeTools.faq2' },
      { path: 'blog', title: 'blog.faqTitle', q: 'blog.faq3' },
      { path: 'resources', title: 'blog.resources.faqTitle', q: 'blog.resources.faq3' },
    ] as const;
    for (const list of pages) {
      await page.goto(`/${locale}/${list.path}`);
      const faq = page.getByRole('region', { name: t(list.title) });
      await faq.getByText(t(`${list.q}Q`)).click();
      await expect(faq.getByText(t(`${list.q}A`))).toBeVisible();
    }
    expect(await axe(page)).toEqual([]);
  });
}

test.describe('Google Workspace Marketplace badge', () => {
  for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
    test(`the home and pricing pages link Google's badge to the listing (${locale})`, async ({
      page,
    }) => {
      const t = createTranslator(locale);
      for (const path of ['', '/pricing']) {
        await page.goto(`/${locale}${path}`);
        const badge = page.getByRole('link', { name: t('marketing.marketplace.badgeAlt') });
        await expect(badge).toHaveAttribute(
          'href',
          'https://workspace.google.com/marketplace/app/teacherhubpro/248264130178',
        );
        const image = badge.getByRole('img');
        await expect(image).toHaveAttribute('src', `/brand/marketplace/${locale}.svg`);
        await expect
          .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
          .toBeGreaterThan(0);
        await expect(page.getByText(t('marketing.marketplace.trademark'))).toBeVisible();
        expect(await axe(page)).toEqual([]);
      }
    });
  }
});
