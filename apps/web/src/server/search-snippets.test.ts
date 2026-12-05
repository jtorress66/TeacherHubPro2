import { describe, expect, it } from 'vitest';
import { auditPage, brandedTitle, type SeoIssue } from '@thp/domain';
import { createTranslator, locales, type MessageKey } from '@thp/i18n';
import { freeToolText } from '../app/[locale]/(marketing)/free-tools/free-tool-text.ts';
import { featureSlugs, freeToolSlugs, legalPages, useCaseSlugs } from './marketing-pages.ts';

// The title and description search engines show for each site page (blog posts and free
// resources are written in the blog editor and checked by the weekly site audit instead).
const pages: readonly (readonly [path: string, title: MessageKey, description: MessageKey])[] = [
  ['/', 'marketing.landing.metaTitle', 'marketing.landing.metaDescription'],
  ['/features', 'marketing.featuresPage.metaTitle', 'marketing.featuresPage.metaDescription'],
  ...featureSlugs.map(
    (slug) =>
      [
        `/features/${slug}`,
        `marketing.features.${slug}.metaTitle`,
        `marketing.features.${slug}.metaDescription`,
      ] as const,
  ),
  ['/ai', 'marketing.ai.metaTitle', 'marketing.ai.metaDescription'],
  ['/use-cases', 'marketing.useCasesPage.metaTitle', 'marketing.useCasesPage.metaDescription'],
  ...useCaseSlugs.map(
    (slug) =>
      [
        `/use-cases/${slug}`,
        `marketing.useCases.${slug}.metaTitle`,
        `marketing.useCases.${slug}.metaDescription`,
      ] as const,
  ),
  ['/pricing', 'marketing.pricingPage.metaTitle', 'marketing.pricingPage.metaDescription'],
  [
    '/integrations',
    'marketing.integrationsPage.metaTitle',
    'marketing.integrationsPage.metaDescription',
  ],
  ['/enterprise', 'marketing.enterprisePage.metaTitle', 'marketing.enterprisePage.metaDescription'],
  ['/contact', 'marketing.contactPage.metaTitle', 'marketing.contactPage.metaDescription'],
  ['/help', 'marketing.helpPage.metaTitle', 'marketing.helpPage.metaDescription'],
  ['/free-tools', 'marketing.freeTools.metaTitle', 'marketing.freeTools.metaDescription'],
  ...freeToolSlugs.map(
    (slug) =>
      [
        `/free-tools/${slug}`,
        freeToolText[slug].metaTitle,
        freeToolText[slug].metaDescription,
      ] as const,
  ),
  ['/blog', 'blog.metaTitle', 'blog.metaDescription'],
  ['/resources', 'blog.resources.metaTitle', 'blog.resources.metaDescription'],
  ['/demo', 'demo.metaTitle', 'demo.metaDescription'],
  ['/try', 'sampleSchool.metaTitle', 'sampleSchool.metaDescription'],
  ...Object.entries(legalPages).map(
    ([slug, key]) =>
      [`/${slug}`, `legal.${key}.metaTitle`, `legal.${key}.metaDescription`] as const,
  ),
];

const snippetIssues = new Set<SeoIssue>([
  'missing_title',
  'short_title',
  'long_title',
  'missing_description',
  'short_description',
  'long_description',
]);

describe('search titles and descriptions', () => {
  it('fit search results on every site page, in every language', () => {
    const problems = locales.flatMap((locale) => {
      const t = createTranslator(locale);
      return pages.flatMap(([path, titleKey, descriptionKey]) => {
        const title = brandedTitle(t(titleKey), 'TeacherHubPro', locale);
        const issues = auditPage({
          ok: true,
          value: {
            url: `https://teacherhubpro.com/${locale}${path}`,
            status: 200,
            redirected: false,
            title,
            description: t(descriptionKey),
            h1Count: 1,
            canonical: null,
            noindex: false,
            lang: locale,
            imagesWithoutAlt: 0,
            words: 1000,
          },
        }).filter((issue) => snippetIssues.has(issue));
        return issues.map((issue) => `${locale}${path}: ${issue}`);
      });
    });
    expect(problems).toEqual([]);
  });
});
