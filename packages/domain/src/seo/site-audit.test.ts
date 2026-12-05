import { describe, expect, it } from 'vitest';
import {
  auditPage,
  auditSite,
  brandedTitle,
  countWords,
  siteAuditIsDue,
  speedCheckUrls,
  type LocalDate,
  type PageFacts,
  type SiteAudit,
} from '../index.ts';

const pr = 'America/Puerto_Rico';
const day = (d: string) => d as LocalDate;

const facts = (overrides: Partial<PageFacts> = {}): PageFacts => ({
  url: 'https://teacherhubpro.com/en/pricing',
  status: 200,
  redirected: false,
  title: 'Pricing for teachers, schools and families | TeacherHubPro',
  description:
    'Plans for one teacher, a whole school or a homeschool family, with a free trial and no card needed.',
  h1Count: 1,
  canonical: overrides.url ?? 'https://teacherhubpro.com/en/pricing',
  noindex: false,
  lang: 'en',
  imagesWithoutAlt: 0,
  words: 650,
  ...overrides,
});

const anAudit = (overrides: Partial<SiteAudit> = {}): SiteAudit => ({
  day: day('2026-12-01'),
  fetchedAt: new Date('2026-12-01T10:00:00Z'),
  sample: false,
  pages: { ok: true, value: { checked: 0, issues: [] } },
  speed: { ok: true, value: [] },
  ...overrides,
});

describe('auditPage', () => {
  it('finds nothing on a page with a good title, description, heading and text', () => {
    expect(auditPage({ ok: true, value: facts() })).toEqual([]);
  });

  it('flags a page that could not be reached, or answered with an error, and checks nothing else', () => {
    expect(
      auditPage({ ok: false, error: 'unreachable', url: 'https://teacherhubpro.com/en' }),
    ).toEqual(['unreachable']);
    expect(auditPage({ ok: true, value: facts({ status: 404, title: null, h1Count: 0 }) })).toEqual(
      ['error_status'],
    );
  });

  it('flags a sitemap address that redirects, a page hidden from search and a canonical elsewhere', () => {
    expect(auditPage({ ok: true, value: facts({ redirected: true }) })).toContain('redirected');
    expect(auditPage({ ok: true, value: facts({ noindex: true }) })).toContain('noindex');
    expect(
      auditPage({ ok: true, value: facts({ canonical: 'https://teacherhubpro.com/en' }) }),
    ).toContain('canonical_elsewhere');
    // A trailing slash is the same address.
    expect(
      auditPage({ ok: true, value: facts({ canonical: 'https://teacherhubpro.com/en/pricing/' }) }),
    ).toEqual([]);
  });

  it('flags missing, short and long titles and descriptions', () => {
    const issuesOf = (overrides: Partial<PageFacts>) =>
      auditPage({ ok: true, value: facts(overrides) });
    expect(issuesOf({ title: null })).toContain('missing_title');
    expect(issuesOf({ title: '  ' })).toContain('missing_title');
    expect(issuesOf({ title: 'Pricing' })).toContain('short_title');
    expect(issuesOf({ title: 'x'.repeat(61) })).toContain('long_title');
    expect(issuesOf({ description: null })).toContain('missing_description');
    expect(issuesOf({ description: 'Plans and prices.' })).toContain('short_description');
    expect(issuesOf({ description: 'x'.repeat(161) })).toContain('long_description');
  });

  it('allows shorter titles and descriptions in Chinese, where each character says more', () => {
    const zh = facts({
      lang: 'zh',
      title: '教师、学校和家庭的价格方案 | TeacherHubPro',
      description:
        '为一位教师、整个学校或在家教育的家庭提供的方案，含免费试用，无需信用卡，随时可以取消。',
    });
    expect(auditPage({ ok: true, value: zh })).toEqual([]);
    expect(auditPage({ ok: true, value: { ...zh, title: 'x'.repeat(40) } })).toContain(
      'long_title',
    );
  });

  it('flags a page without one main heading, without a language, with unlabelled images or little text', () => {
    const issuesOf = (overrides: Partial<PageFacts>) =>
      auditPage({ ok: true, value: facts(overrides) });
    expect(issuesOf({ h1Count: 0 })).toContain('no_h1');
    expect(issuesOf({ h1Count: 2 })).toContain('many_h1');
    expect(issuesOf({ lang: null })).toContain('missing_lang');
    expect(issuesOf({ imagesWithoutAlt: 2 })).toContain('images_without_alt');
    expect(issuesOf({ words: 120 })).toContain('thin_content');
  });
});

describe('auditSite', () => {
  it('lists each problem with the pages that have it, and counts the pages checked', () => {
    const audit = auditSite([
      { ok: true, value: facts() },
      { ok: true, value: facts({ url: 'https://teacherhubpro.com/en/demo', h1Count: 0 }) },
      { ok: true, value: facts({ url: 'https://teacherhubpro.com/es/demo', h1Count: 0 }) },
      { ok: false, error: 'unreachable', url: 'https://teacherhubpro.com/fr/demo' },
    ]);
    expect(audit.checked).toBe(4);
    expect(audit.issues).toContainEqual({
      issue: 'no_h1',
      urls: ['https://teacherhubpro.com/en/demo', 'https://teacherhubpro.com/es/demo'],
    });
    expect(audit.issues).toContainEqual({
      issue: 'unreachable',
      urls: ['https://teacherhubpro.com/fr/demo'],
    });
  });

  it('flags the same title or description used on more than one page', () => {
    const audit = auditSite([
      { ok: true, value: facts({ url: 'https://teacherhubpro.com/en/a' }) },
      { ok: true, value: facts({ url: 'https://teacherhubpro.com/en/b' }) },
      {
        ok: true,
        value: facts({
          url: 'https://teacherhubpro.com/en/c',
          title: 'Another page title for the site',
        }),
      },
    ]);
    expect(audit.issues).toContainEqual({
      issue: 'duplicate_title',
      urls: ['https://teacherhubpro.com/en/a', 'https://teacherhubpro.com/en/b'],
    });
    expect(audit.issues.find((i) => i.issue === 'duplicate_description')?.urls).toHaveLength(3);
  });

  it('adds the brand to a title that leaves it out, when it still fits', () => {
    expect(brandedTitle('Lesson planning', 'TeacherHubPro', 'en')).toBe(
      'Lesson planning | TeacherHubPro',
    );
    expect(brandedTitle('课程计划', 'TeacherHubPro', 'zh')).toBe('课程计划 | TeacherHubPro');
  });

  it('keeps a title that already names the brand, or would grow too long', () => {
    expect(brandedTitle('Pricing | TeacherHubPro', 'TeacherHubPro', 'en')).toBe(
      'Pricing | TeacherHubPro',
    );
    const long = 'How to keep parents informed without sending emails';
    expect(brandedTitle(long, 'TeacherHubPro', 'en')).toBe(long);
    expect(brandedTitle('如何在不发送大量邮件的情况下让家长了解', 'TeacherHubPro', 'zh')).toBe(
      '如何在不发送大量邮件的情况下让家长了解',
    );
  });

  it('does not count a page and its translation with the same title as duplicates', () => {
    const audit = auditSite([
      { ok: true, value: facts({ url: 'https://teacherhubpro.com/en/ferpa', lang: 'en' }) },
      { ok: true, value: facts({ url: 'https://teacherhubpro.com/es/ferpa', lang: 'es' }) },
      { ok: true, value: facts({ url: 'https://teacherhubpro.com/fr/ferpa', lang: 'FR' }) },
    ]);
    expect(audit.issues.map((i) => i.issue)).not.toContain('duplicate_title');
    expect(audit.issues.map((i) => i.issue)).not.toContain('duplicate_description');
  });

  it('puts the problems that keep pages out of search first, then the most common', () => {
    const audit = auditSite([
      { ok: true, value: facts({ url: 'https://teacherhubpro.com/en/a', words: 10 }) },
      {
        ok: true,
        value: facts({
          url: 'https://teacherhubpro.com/en/b',
          words: 10,
          noindex: true,
          title: 'A different title for the second page',
          description:
            'A different description for the second page, long enough to be shown in full by search.',
        }),
      },
    ]);
    expect(audit.issues.map((i) => i.issue)).toEqual(['noindex', 'thin_content']);
  });
});

describe('countWords', () => {
  it('counts words by spaces, and Chinese characters at about two per word', () => {
    expect(countWords('Plan a whole week  of lessons')).toBe(6);
    expect(countWords('')).toBe(0);
    expect(countWords('教师的备课工具')).toBe(4);
  });
});

describe('speedCheckUrls', () => {
  it('checks the home page, pricing, the blog and free resources in English and Spanish', () => {
    expect(speedCheckUrls('https://teacherhubpro.com')).toEqual([
      'https://teacherhubpro.com/en',
      'https://teacherhubpro.com/es',
      'https://teacherhubpro.com/en/pricing',
      'https://teacherhubpro.com/en/blog',
      'https://teacherhubpro.com/en/resources',
    ]);
  });
});

describe('siteAuditIsDue', () => {
  it('runs the first audit from 5:00 Puerto Rico time', () => {
    expect(siteAuditIsDue(new Date('2026-12-04T08:59:00Z'), null, pr)).toBe(false);
    expect(siteAuditIsDue(new Date('2026-12-04T09:00:00Z'), null, pr)).toBe(true);
  });

  it('runs again a week after the last audit, even one that failed', () => {
    const last = anAudit({ pages: { ok: false, error: 'unavailable' } });
    expect(siteAuditIsDue(new Date('2026-12-07T12:00:00Z'), last, pr)).toBe(false);
    expect(siteAuditIsDue(new Date('2026-12-08T08:59:00Z'), last, pr)).toBe(false);
    expect(siteAuditIsDue(new Date('2026-12-08T09:00:00Z'), last, pr)).toBe(true);
  });
});
