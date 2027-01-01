import { brandedTitle } from '@thp/domain';
import { locales, type Locale } from '@thp/i18n';

// The public site's pages, for routing, the sitemap and search-engine metadata.

export const featureSlugs = [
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
] as const;
export type FeatureSlug = (typeof featureSlugs)[number];

/** The free tools anyone can use without an account; nothing typed into them is sent or saved. */
export const freeToolSlugs = ['grade-calculator', 'group-maker', 'rubric-maker'] as const;
export type FreeToolSlug = (typeof freeToolSlugs)[number];

/** A real screen of each tool in use, with made-up names (e2e/tour/free-tools.spec.ts). */
export const toolImage = (locale: Locale, slug: FreeToolSlug): string =>
  `/free-tools/${locale}/${slug}.jpg`;

export const useCaseSlugs = ['classroom-teachers', 'homeschool', 'tutors', 'schools'] as const;
export type UseCaseSlug = (typeof useCaseSlugs)[number];

/** The audiences whose page also shows how Courses work, with their screens. */
const withCourses: ReadonlySet<UseCaseSlug> = new Set<UseCaseSlug>(['homeschool']);
export const showsCourses = (slug: UseCaseSlug): boolean => withCourses.has(slug);

/** Each legal page's path and its key in the `legal` catalog group. */
export const legalPages = {
  privacy: 'privacy',
  terms: 'terms',
  cookies: 'cookies',
  accessibility: 'accessibility',
  'acceptable-use': 'acceptableUse',
  ferpa: 'ferpa',
  coppa: 'coppa',
  'ai-governance': 'aiGovernance',
  trust: 'trust',
} as const;
export type LegalSlug = keyof typeof legalPages;

/** How many titled sections each legal page has in the catalogs. */
export const legalSections: Readonly<Record<LegalSlug, number>> = {
  privacy: 11,
  terms: 6,
  cookies: 3,
  accessibility: 5,
  'acceptable-use': 3,
  ferpa: 3,
  coppa: 3,
  'ai-governance': 5,
  trust: 5,
};
export const legalSlugs = Object.keys(legalPages) as LegalSlug[];

/** The white paper for schools: a tagged PDF in `public/`, made from `docs/papers/`. */
export const whitePaperPath = '/papers/student-data-and-ai.pdf';
/** Three teachers' evaluations, quoted with their permission: a tagged PDF made from `docs/papers/`. */
export const caseStudyPath = '/papers/teacher-case-study.pdf';

/** The date each legal page last changed, shown on the page. Change it with the page's text. */
export const legalUpdatedOn: Readonly<Record<LegalSlug, string>> = {
  privacy: '2026-12-10',
  terms: '2026-11-20',
  cookies: '2026-11-20',
  accessibility: '2026-12-10',
  'acceptable-use': '2026-11-20',
  ferpa: '2026-11-20',
  coppa: '2026-11-20',
  'ai-governance': '2026-11-20',
  trust: '2026-12-10',
};

const oneOf =
  <T extends string>(list: readonly T[]) =>
  (value: string): value is T =>
    (list as readonly string[]).includes(value);

export const isFeatureSlug = oneOf(featureSlugs);
export const isUseCaseSlug = oneOf(useCaseSlugs);
export const isFreeToolSlug = oneOf(freeToolSlugs);
export const isLegalSlug = oneOf(legalSlugs);

const staticPaths = [
  '',
  '/features',
  '/demo',
  '/try',
  '/ai',
  '/use-cases',
  '/pricing',
  '/integrations',
  '/enterprise',
  '/contact',
  '/help',
  '/help/games',
  '/help/games/summary',
  '/free-tools',
  '/blog',
  '/resources',
  '/accessibility-report',
  '/about',
];

/** Every public page's path after the language, e.g. "/pricing" ("" is the home page). */
export const marketingPaths = (): string[] => [
  ...staticPaths,
  ...featureSlugs.map((slug) => `/features/${slug}`),
  ...useCaseSlugs.map((slug) => `/use-cases/${slug}`),
  ...freeToolSlugs.map((slug) => `/free-tools/${slug}`),
  ...legalSlugs.map((slug) => `/${slug}`),
];

/** How search engines name each language; the Chinese pages are in simplified characters. */
const hreflang = (locale: Locale): string => (locale === 'zh' ? 'zh-Hans' : locale);

/** Every language is fully translated, so each page names all seven versions as alternates. */
const languageAlternates = (site: string, path: string) => ({
  ...Object.fromEntries(locales.map((l) => [hreflang(l), `${site}/${l}${path}`])),
  'x-default': `${site}/en${path}`,
});

export interface SitemapEntry {
  readonly url: string;
  readonly alternates: Readonly<Record<string, string>>;
}

export const sitemapEntries = (site: string): SitemapEntry[] =>
  marketingPaths().flatMap((path) =>
    locales.map((locale) => ({
      url: `${site}/${locale}${path}`,
      alternates: languageAlternates(site, path),
    })),
  );

/** Crawlers may read the public site, but not the app, private links, live games or the API. */
export const robotsRules = (site: string) => ({
  allow: '/',
  disallow: [
    '/*/app',
    '/*/p/',
    '/*/s/',
    '/*/play',
    '/*/dev',
    '/*/set-password',
    '/*/confirm-email',
    '/api/',
  ],
  sitemap: `${site}/sitemap.xml`,
});

/** For sign-in pages: search engines may follow their links but should not list them. */
export const notListed = { index: false, follow: true } as const;

/** A page's title, description, canonical address, language alternates and sharing card. */
export const pageMetadata = (
  site: string,
  locale: Locale,
  path: string,
  pageTitle: string,
  description: string,
) => {
  const title = brandedTitle(pageTitle, 'TeacherHubPro', locale);
  return {
    title,
    description,
    alternates: {
      canonical: `${site}/${locale}${path}`,
      languages: languageAlternates(site, path),
    },
    openGraph: {
      title,
      description,
      url: `${site}/${locale}${path}`,
      siteName: 'TeacherHubPro',
      type: 'website' as const,
      locale,
    },
  };
};
