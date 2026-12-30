import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { blogLinkablePaths } from '@thp/domain';
import { locales } from '@thp/i18n';
import {
  featureSlugs,
  freeToolSlugs,
  isFeatureSlug,
  isLegalSlug,
  isUseCaseSlug,
  legalSlugs,
  legalUpdatedOn,
  marketingPaths,
  pageMetadata,
  showsCourses,
  robotsRules,
  sitemapEntries,
  useCaseSlugs,
  whitePaperPath,
  caseStudyPath,
} from './marketing-pages.ts';

const site = 'https://teacherhubpro.com';

describe('the marketing pages', () => {
  it('knows its free tools', () => {
    expect(freeToolSlugs).toEqual(['grade-calculator', 'group-maker', 'rubric-maker']);
  });

  it('knows its feature, use-case and legal slugs', () => {
    expect(featureSlugs).toEqual([
      'prep-agent',
      'lesson-planning',
      'courses',
      'presentations',
      'ai-tools',
      'games',
      'learning-paths',
      'attendance',
      'command-center',
      'online-tests',
      'gradebook',
      'interventions',
      'family-portal',
      'workflow',
    ]);
    expect(useCaseSlugs).toEqual(['classroom-teachers', 'homeschool', 'tutors', 'schools']);
    expect(legalSlugs).toContain('privacy');
    expect(isFeatureSlug('gradebook')).toBe(true);
    expect(isFeatureSlug('sso')).toBe(false);
    expect(isUseCaseSlug('tutors')).toBe(true);
    expect(isLegalSlug('soc-2')).toBe(false);
  });

  it('shows Courses to homeschool families', () => {
    expect(useCaseSlugs.filter(showsCourses)).toEqual(['homeschool']);
  });

  it('lists every public page', () => {
    const paths = marketingPaths();
    expect(paths).toContain('');
    expect(paths).toContain('/pricing');
    expect(paths).toContain('/demo');
    expect(paths).toContain('/try');
    expect(paths).toContain('/about');
    expect(paths).toContain('/features/attendance');
    expect(paths).toEqual(
      expect.arrayContaining([
        '/free-tools',
        '/free-tools/grade-calculator',
        '/free-tools/group-maker',
        '/free-tools/rubric-maker',
      ]),
    );
    expect(paths).toContain('/use-cases/schools');
    expect(paths).toContain('/ai-governance');
    expect(paths).not.toContain('/school-privacy');
    expect(paths).not.toContain('/homeschool');
  });
});

describe('sitemapEntries', () => {
  it('has every page in every language, each naming all seven languages as alternates', () => {
    const entries = sitemapEntries(site);
    expect(entries).toHaveLength(marketingPaths().length * locales.length);
    const pricing = entries.find((e) => e.url === `${site}/fr/pricing`);
    expect(pricing?.alternates).toEqual({
      en: `${site}/en/pricing`,
      es: `${site}/es/pricing`,
      fr: `${site}/fr/pricing`,
      pt: `${site}/pt/pricing`,
      de: `${site}/de/pricing`,
      it: `${site}/it/pricing`,
      'zh-Hans': `${site}/zh/pricing`,
      'x-default': `${site}/en/pricing`,
    });
  });
});

describe('robotsRules', () => {
  it('lets crawlers read the site but not the app, private links or the API', () => {
    const rules = robotsRules(site);
    expect(rules.sitemap).toBe(`${site}/sitemap.xml`);
    expect(rules.disallow).toEqual(
      expect.arrayContaining([
        '/*/app',
        '/*/p/',
        '/*/s/',
        '/*/play',
        '/*/dev',
        '/*/set-password',
        '/*/confirm-email',
        '/api/',
      ]),
    );
  });
});

describe('pageMetadata', () => {
  it('keeps a title that already names TeacherHubPro as it is', () => {
    expect(pageMetadata(site, 'en', '/pricing', 'Pricing | TeacherHubPro', 'Plans').title).toBe(
      'Pricing | TeacherHubPro',
    );
  });

  it('gives a title, description, canonical and language alternates', () => {
    expect(pageMetadata(site, 'es', '/pricing', 'Precios', 'Planes')).toEqual({
      title: 'Precios | TeacherHubPro',
      description: 'Planes',
      alternates: {
        canonical: `${site}/es/pricing`,
        languages: {
          en: `${site}/en/pricing`,
          es: `${site}/es/pricing`,
          fr: `${site}/fr/pricing`,
          pt: `${site}/pt/pricing`,
          de: `${site}/de/pricing`,
          it: `${site}/it/pricing`,
          'zh-Hans': `${site}/zh/pricing`,
          'x-default': `${site}/en/pricing`,
        },
      },
      openGraph: {
        title: 'Precios | TeacherHubPro',
        description: 'Planes',
        url: `${site}/es/pricing`,
        siteName: 'TeacherHubPro',
        type: 'website',
        locale: 'es',
      },
    });
  });
});

describe('legalSections', () => {
  it('matches the sections each legal page has in English and Spanish', async () => {
    const { catalogs } = await import('@thp/i18n');
    const { legalSections, legalPages } = await import('./marketing-pages.ts');
    for (const [slug, count] of Object.entries(legalSections)) {
      for (const language of ['en', 'es'] as const) {
        const page = catalogs[language].legal[
          legalPages[slug as keyof typeof legalPages]
        ] as unknown as Record<string, string>;
        const titles = Object.keys(page).filter((key) => /^s\d+Title$/u.test(key));
        expect(titles, `${language} ${slug}`).toHaveLength(count);
      }
    }
  });
});

describe('the privacy policy', () => {
  it('is the one privacy page: the agreement, where data is kept, the breach notice and the privacy email', async () => {
    const { catalogs } = await import('@thp/i18n');
    const text = Object.values(catalogs.en.legal.privacy).join(' ');
    expect(text).toContain('National Data Privacy Agreement');
    expect(text).toContain('Virginia, USA');
    expect(text).toContain('72 hours');
    expect(text).toContain('privacy@teacherhubpro.com');
    for (const provider of [
      'Render',
      'Stripe',
      'Anthropic',
      'OpenAI',
      'Google',
      'Canva',
      'Microsoft',
    ]) {
      expect(text).toContain(provider);
    }
  });

  it('names the Settings buttons that download or delete a school’s data, in every language', async () => {
    const { catalogs, locales } = await import('@thp/i18n');
    for (const locale of locales) {
      const catalog = catalogs[locale];
      const keeping = catalog.legal.privacy.s7Text;
      expect(keeping, locale).toContain(catalog.schoolExport.title);
      expect(keeping, locale).toContain(catalog.schoolDeletion.title);
      expect(keeping, locale).toContain(catalog.nav.settings);
    }
  });

  it('states the Google Limited Use promise and that Google data never trains AI, in every language', async () => {
    const { catalogs, locales } = await import('@thp/i18n');
    for (const locale of locales) {
      const google = catalogs[locale].legal.privacy.s10Text;
      // Google's reviewers look for the policy by its English name, so it stays in English.
      expect(google, locale).toContain('Google API Services User Data Policy');
      expect(google, locale).toContain('Limited Use');
      expect(google, locale).toMatch(/AI|IA|KI|人工智能/u);
    }
    expect(catalogs.en.legal.privacy.s10Text).toContain(
      'We do not use Google user data to develop, improve or train generalized AI or machine-learning models.',
    );
    expect(catalogs.en.legal.privacy.s11Title).toBe('Contact');
  });

  it('is pointed to from the trust center in every language', async () => {
    const { catalogs, locales } = await import('@thp/i18n');
    for (const locale of locales) {
      expect(catalogs[locale].legal.trust.s5Text, locale).toContain('privacy@teacherhubpro.com');
    }
  });
});

describe('the papers for schools', () => {
  // Schools and directories (ISTE's EdTech Index) read them; each must be a PDF screen readers can follow.
  it.each([whitePaperPath, caseStudyPath])(
    '%s is a tagged English PDF in the public folder',
    (path) => {
      const pdf = readFileSync(new URL(`../../public${path}`, import.meta.url)).toString('latin1');
      expect(pdf.startsWith('%PDF-')).toBe(true);
      expect(pdf).toContain('/StructTreeRoot');
      expect(pdf).toMatch(/\/Lang \(en\)/u);
    },
  );

  it('is linked from the trust center in every language', async () => {
    const { catalogs, locales } = await import('@thp/i18n');
    for (const locale of locales) {
      expect(catalogs[locale].legal.trust.whitePaperLink, locale).toContain('PDF');
    }
  });
});

describe('quantum readiness', () => {
  // The live-site check (e2e/smoke) proves the site still offers the post-quantum key exchange.
  it('the trust center and privacy page name the post-quantum connection and AES-256, in every language', async () => {
    const { catalogs, locales } = await import('@thp/i18n');
    for (const locale of locales) {
      for (const text of [
        catalogs[locale].legal.trust.s3Text,
        catalogs[locale].legal.privacy.s6Text,
      ]) {
        expect(text, locale).toContain('TLS 1.3');
        expect(text, locale).toContain('ML-KEM');
        expect(text, locale).toContain('AES-256');
      }
    }
  });

  it('dates the pages that changed with it', () => {
    expect(legalUpdatedOn.privacy).toBe('2026-12-10');
    expect(legalUpdatedOn.trust).toBe('2026-12-10');
    expect(legalUpdatedOn.terms).toBe('2026-11-20');
  });
});

describe('the accessibility statement', () => {
  it('names the standard, offers the report, and is honest about what is not done yet', async () => {
    const { catalogs } = await import('@thp/i18n');
    const text = Object.values(catalogs.en.legal.accessibility).join(' ');
    expect(text).toContain('WCAG 2.2 level AA');
    expect(text).toContain('accessibility report (VPAT)');
    expect(text).toContain('not tagged for screen readers');
    expect(text).toContain('not yet tested with people who use screen readers');
    // The report is public now, so the page no longer says it is sent on request.
    expect(text).not.toContain('on request');
    // The site is always dark on screen: it does not follow a light or dark setting.
    expect(text).not.toContain('light or dark setting');
  });
});

describe('the AI governance page', () => {
  it('says the AI providers do not train on what we send and keep it at most 30 days', async () => {
    const { catalogs, locales } = await import('@thp/i18n');
    expect(catalogs.en.legal.aiGovernance.s5Text).toContain(
      'do not use what we send them to train their models',
    );
    for (const locale of locales) {
      expect(catalogs[locale].legal.aiGovernance.s5Text, locale).toContain('30');
    }
  });
});

describe('the pages a drafted blog post may link to', () => {
  it('all exist on the public site', () => {
    // The site's pages, and the sign-up page a post may invite readers to.
    const paths = ['', '/signup', ...marketingPaths()];
    for (const path of blogLinkablePaths) expect(paths, path).toContain(path);
  });
});
