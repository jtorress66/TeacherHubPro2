import { businessTimeZone } from '../business/business.ts';
import type { Result } from '../shared/result.ts';
import {
  addDays,
  compareDates,
  instantIn,
  localDateIn,
  type LocalDate,
} from '../shared/local-date.ts';
import type { SeoSourceError } from './seo.ts';

// The site audit: once a week the worker reads every page in the sitemap and checks what search
// engines look at (title, description, main heading, language, text), and asks Google's
// PageSpeed Insights how fast the main pages load on a phone. Only the public website.

/** The worker job behind the Run audit now button. */
export const siteAuditJobKind = 'seo.audit';

/** Audits run from this hour, by the owner's clock, a week after the last one. */
export const siteAuditHour = 5;
export const siteAuditEveryDays = 7;

/** Never read more pages than this in one audit. */
export const maxAuditPages = 500;

/** What a page tells search engines, as read from its HTML. */
export interface PageFacts {
  /** The address in the sitemap. */
  readonly url: string;
  /** The HTTP status after any redirects. */
  readonly status: number;
  /** The sitemap address sent the reader somewhere else. */
  readonly redirected: boolean;
  readonly title: string | null;
  readonly description: string | null;
  readonly h1Count: number;
  readonly canonical: string | null;
  /** A robots meta tag (or header) tells search engines to leave it out. */
  readonly noindex: boolean;
  /** The `lang` of the page, e.g. "en" or "zh-CN". */
  readonly lang: string | null;
  readonly imagesWithoutAlt: number;
  /** Words of visible text (see `countWords`). */
  readonly words: number;
}

/** A page as read: its facts, or the address that could not be reached. */
export type PageRead =
  | { readonly ok: true; readonly value: PageFacts }
  | { readonly ok: false; readonly error: 'unreachable'; readonly url: string };

/**
 * The problems an audit finds, the ones that keep a page out of search first. Each has a name and
 * a how-to-fix line on the SEO page.
 */
export const seoIssues = [
  'unreachable',
  'error_status',
  'noindex',
  'redirected',
  'canonical_elsewhere',
  'missing_title',
  'missing_description',
  'duplicate_title',
  'duplicate_description',
  'short_title',
  'long_title',
  'short_description',
  'long_description',
  'no_h1',
  'many_h1',
  'missing_lang',
  'thin_content',
  'images_without_alt',
] as const;
export type SeoIssue = (typeof seoIssues)[number];

/** These keep a page out of search, so they are listed first whatever their count. */
const blocking: ReadonlySet<SeoIssue> = new Set([
  'unreachable',
  'error_status',
  'noindex',
  'redirected',
  'canonical_elsewhere',
]);

/** Lengths search engines show in full, in characters; Chinese ones are about half. */
const limits = {
  title: { short: 30, long: 60 },
  description: { short: 70, long: 160 },
} as const;
const thinWords = 200;

const lengthScale = (lang: string | null): number =>
  lang?.toLowerCase().startsWith('zh') === true ? 0.5 : 1;

const trimmed = (text: string | null): string => text?.trim() ?? '';

/** Counts what a reader sees as one character, so an accent or emoji counts once. */
const characters = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/** Without a trailing slash, so `/en/` and `/en` are the same address. */
const sameAddress = (a: string, b: string): boolean =>
  a.replace(/\/+$/u, '') === b.replace(/\/+$/u, '');

function lengthIssues(
  text: string,
  limit: { readonly short: number; readonly long: number },
  scale: number,
  codes: readonly [SeoIssue, SeoIssue, SeoIssue],
): SeoIssue[] {
  const [missing, short, long] = codes;
  if (text === '') return [missing];
  const length = [...characters.segment(text)].length;
  if (length < limit.short * scale) return [short];
  if (length > limit.long * scale) return [long];
  return [];
}

/** Whether a title or description is missing, too short or too long for search results. */
export function snippetLength(
  part: 'title' | 'description',
  text: string,
  lang: string | null,
): 'missing' | 'short' | 'long' | null {
  const [problem] = lengthIssues(text.trim(), limits[part], lengthScale(lang), [
    'missing_title',
    'short_title',
    'long_title',
  ]);
  if (problem === undefined) return null;
  return problem === 'missing_title' ? 'missing' : problem === 'short_title' ? 'short' : 'long';
}

/**
 * The page title with the brand after it ("Lesson planning | TeacherHubPro"), unless it already
 * names the brand or would then be too long for search results.
 */
export function brandedTitle(title: string, brand: string, lang: string): string {
  if (title.includes(brand)) return title;
  const branded = `${title} | ${brand}`;
  const length = [...characters.segment(branded)].length;
  return length > limits.title.long * lengthScale(lang) ? title : branded;
}

/** The problems on one page. A page that did not load is only that problem. */
export function auditPage(read: PageRead): SeoIssue[] {
  if (!read.ok) return ['unreachable'];
  const page = read.value;
  if (page.status >= 400) return ['error_status'];
  const scale = lengthScale(page.lang);
  const issues: SeoIssue[] = [];
  if (page.noindex) issues.push('noindex');
  if (page.redirected) issues.push('redirected');
  if (page.canonical !== null && !sameAddress(page.canonical, page.url)) {
    issues.push('canonical_elsewhere');
  }
  issues.push(
    ...lengthIssues(trimmed(page.title), limits.title, scale, [
      'missing_title',
      'short_title',
      'long_title',
    ]),
    ...lengthIssues(trimmed(page.description), limits.description, scale, [
      'missing_description',
      'short_description',
      'long_description',
    ]),
  );
  if (page.h1Count === 0) issues.push('no_h1');
  if (page.h1Count > 1) issues.push('many_h1');
  if (trimmed(page.lang) === '') issues.push('missing_lang');
  if (page.words < thinWords) issues.push('thin_content');
  if (page.imagesWithoutAlt > 0) issues.push('images_without_alt');
  return issues;
}

/** One problem and the pages that have it, in sitemap order. */
export interface SiteIssue {
  readonly issue: SeoIssue;
  readonly urls: readonly string[];
}

export interface SitePagesAudit {
  /** Pages read from the sitemap. */
  readonly checked: number;
  /** Blocking problems first, then the most common. */
  readonly issues: readonly SiteIssue[];
}

/** The pages (that loaded) sharing a text with another page. */
function duplicates(
  pages: readonly PageFacts[],
  textOf: (page: PageFacts) => string | null,
): string[] {
  // A translation may share its page's title ("FERPA"); search engines read the language
  // versions as one page, so only pages in the same language can be duplicates.
  const byText = new Map<string, string[]>();
  for (const page of pages) {
    const text = trimmed(textOf(page)).toLowerCase();
    if (text === '') continue;
    const key = JSON.stringify([trimmed(page.lang).toLowerCase(), text]);
    byText.set(key, [...(byText.get(key) ?? []), page.url]);
  }
  return [...byText.values()].filter((urls) => urls.length > 1).flat();
}

/** Every page's problems, grouped by problem, plus titles and descriptions used twice. */
export function auditSite(reads: readonly PageRead[]): SitePagesAudit {
  const urlsByIssue = new Map<SeoIssue, string[]>();
  const add = (issue: SeoIssue, url: string) => {
    urlsByIssue.set(issue, [...(urlsByIssue.get(issue) ?? []), url]);
  };
  for (const read of reads) {
    const url = read.ok ? read.value.url : read.url;
    for (const issue of auditPage(read)) add(issue, url);
  }
  const loaded = reads.flatMap((read) => (read.ok && read.value.status < 400 ? [read.value] : []));
  const sitemapOrder = new Map(loaded.map((page, index) => [page.url, index]));
  const inOrder = (urls: string[]) =>
    urls.sort((a, b) => (sitemapOrder.get(a) ?? 0) - (sitemapOrder.get(b) ?? 0));
  for (const url of inOrder(duplicates(loaded, (page) => page.title))) add('duplicate_title', url);
  for (const url of inOrder(duplicates(loaded, (page) => page.description))) {
    add('duplicate_description', url);
  }
  const rank = (issue: SeoIssue) => (blocking.has(issue) ? 0 : 1);
  const issues = [...urlsByIssue.entries()]
    .map(([issue, urls]) => ({ issue, urls }))
    .sort(
      (a, b) =>
        rank(a.issue) - rank(b.issue) ||
        (rank(a.issue) === 0 ? 0 : b.urls.length - a.urls.length) ||
        seoIssues.indexOf(a.issue) - seoIssues.indexOf(b.issue),
    );
  return { checked: reads.length, issues };
}

const cjk = /[぀-ヿ㐀-䶿一-鿿豈-﫿]/gu;

/** Words in a text: by spaces, with Chinese (and Japanese) characters at about two per word. */
export function countWords(text: string): number {
  const characters = text.match(cjk)?.length ?? 0;
  const spaced = text
    .replace(cjk, ' ')
    .split(/\s+/u)
    .filter((word) => word !== '').length;
  return spaced + Math.round(characters / 2);
}

/** Pages whose speed PageSpeed Insights checks each week, on a phone. */
const speedCheckPaths = ['/en', '/es', '/en/pricing', '/en/blog', '/en/resources'] as const;

export const speedCheckUrls = (siteUrl: string): string[] =>
  speedCheckPaths.map((path) => `${siteUrl.replace(/\/+$/u, '')}${path}`);

/** PageSpeed Insights' lab numbers for one page on a phone. */
export interface PageSpeedScores {
  /** Lighthouse's performance score, 0 to 100. */
  readonly performance: number;
  /** Lighthouse's SEO score, 0 to 100. */
  readonly seo: number;
  /** Largest contentful paint: when the main content shows, in milliseconds. */
  readonly lcpMs: number;
  /** Cumulative layout shift: how much the page jumps while loading (under 0.1 is good). */
  readonly cls: number;
}

export interface PageSpeedRow {
  readonly url: string;
  /** Null when this one page could not be checked. */
  readonly scores: PageSpeedScores | null;
}

/** Why the site's pages could not be listed. */
export type SitemapError = 'unavailable';

/** One week's audit. */
export interface SiteAudit {
  readonly day: LocalDate;
  readonly fetchedAt: Date;
  /** Made-up pages or speeds from the stand-ins used on local runs and in tests. */
  readonly sample: boolean;
  readonly pages: Result<SitePagesAudit, SitemapError>;
  /** Fails as a whole when no page could be checked (e.g. no key), with the first reason. */
  readonly speed: Result<readonly PageSpeedRow[], SeoSourceError>;
}

/** Due from `siteAuditHour` once there was no audit in the last week, even a failed one. */
export function siteAuditIsDue(
  now: Date,
  last: SiteAudit | null,
  timeZone: string = businessTimeZone,
): boolean {
  const today = localDateIn(now, timeZone);
  if (last !== null && compareDates(today, addDays(last.day, siteAuditEveryDays)) < 0) return false;
  return now.getTime() >= instantIn(today, siteAuditHour, 0, timeZone).getTime();
}
