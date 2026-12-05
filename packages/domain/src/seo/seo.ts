import type { DateRange } from '../attendance/attendance-report.ts';
import { businessTimeZone } from '../business/business.ts';
import type { Result } from '../shared/result.ts';
import {
  addDays,
  compareDates,
  instantIn,
  localDateIn,
  type LocalDate,
} from '../shared/local-date.ts';

// SEO data: how the site does in Google and Bing search, collected each morning for the
// business assistant. Only search numbers about the website; never anything about people.

/** Where the numbers come from; a new search engine is a new source and an adapter for it. */
export const seoSources = ['google', 'bing'] as const;
export type SeoSource = (typeof seoSources)[number];

/** The numbers are collected each day from this hour, by the owner's clock (before the brief). */
export const seoCollectHour = 6;

/** The worker job behind the Refresh now button. */
export const seoJobKinds = { collect: 'seo.collect' } as const;

/** Each window is this many days. */
export const seoWindowDays = 28;

/** Search engines settle a day's numbers after about two days, so the windows end three days ago. */
export const seoDataLagDays = 3;

/** How many searches and pages a report keeps, the most clicked first. */
export const maxSeoRows = 50;

/** The last 28 settled days, and the 28 before them to compare with (both ends included). */
export interface SeoWindows {
  readonly current: DateRange;
  readonly previous: DateRange;
}

export interface SearchTotals {
  readonly clicks: number;
  readonly impressions: number;
  /** Average position in the results (1 is the top), or null when the source does not give it. */
  readonly position: number | null;
}

/** One search (or page) and how it did. */
export interface SearchRow extends SearchTotals {
  readonly key: string;
}

export interface SearchPerformance {
  readonly current: SearchTotals;
  readonly previous: SearchTotals;
  /** The current window's searches, most clicked first, at most `maxSeoRows`. */
  readonly queries: readonly SearchRow[];
  /** The current window's pages (full addresses), most clicked first, at most `maxSeoRows`. */
  readonly pages: readonly SearchRow[];
}

/**
 * Why a source gave no numbers: no key set up, the key was refused, the site is not in the
 * account, or the service did not answer.
 */
export const seoSourceErrors = [
  'not_connected',
  'unauthorized',
  'not_found',
  'unavailable',
] as const;
export type SeoSourceError = (typeof seoSourceErrors)[number];

/** One source's numbers as collected on a day. */
export interface SeoReport {
  readonly source: SeoSource;
  readonly day: LocalDate;
  readonly fetchedAt: Date;
  /** Made-up numbers from the stand-in used on local runs and in tests. */
  readonly sample: boolean;
  readonly result: Result<SearchPerformance, SeoSourceError>;
}

export function seoWindows(today: LocalDate): SeoWindows {
  const end = addDays(today, -seoDataLagDays);
  const start = addDays(end, 1 - seoWindowDays);
  return {
    current: { from: start, to: end },
    previous: { from: addDays(start, -seoWindowDays), to: addDays(start, -1) },
  };
}

/**
 * True when a source has no report for today yet and it is past `seoCollectHour`. A source that
 * failed today waits for tomorrow or the Refresh button, so a broken key never retries in a loop.
 */
export function seoCollectIsDue(
  now: Date,
  last: SeoReport | null,
  timeZone: string = businessTimeZone,
): boolean {
  const today = localDateIn(now, timeZone);
  if (last?.day === today) return false;
  return now.getTime() >= instantIn(today, seoCollectHour, 0, timeZone).getTime();
}

export const clickRate = (totals: SearchTotals): number =>
  totals.impressions === 0 ? 0 : totals.clicks / totals.impressions;

/** The change in whole percent, or null when there was nothing before to compare with. */
export const percentChange = (current: number, previous: number): number | null =>
  previous === 0 ? null : Math.round(((current - previous) / previous) * 100);

/** A search engine's count for one search (or page) on one day or week. */
export interface DatedSearchRow {
  readonly date: LocalDate;
  readonly key: string;
  readonly clicks: number;
  readonly impressions: number;
}

const inRange = (date: LocalDate, range: DateRange): boolean =>
  compareDates(date, range.from) >= 0 && compareDates(date, range.to) <= 0;

/** Adds up the rows dated inside a window; such sources give no position. */
export function totalsIn(rows: readonly DatedSearchRow[], range: DateRange): SearchTotals {
  const inside = rows.filter((row) => inRange(row.date, range));
  return {
    clicks: inside.reduce((sum, row) => sum + row.clicks, 0),
    impressions: inside.reduce((sum, row) => sum + row.impressions, 0),
    position: null,
  };
}

const byClicks = (a: SearchRow, b: SearchRow): number =>
  b.clicks - a.clicks || b.impressions - a.impressions || a.key.localeCompare(b.key);

/** The rows dated inside a window added up per search (or page), most clicked first. */
export function topRowsIn(
  rows: readonly DatedSearchRow[],
  range: DateRange,
  limit: number,
): SearchRow[] {
  const sums = new Map<string, SearchRow>();
  for (const row of rows.filter((r) => inRange(r.date, range))) {
    const sum = sums.get(row.key) ?? { key: row.key, clicks: 0, impressions: 0, position: null };
    sums.set(row.key, {
      ...sum,
      clicks: sum.clicks + row.clicks,
      impressions: sum.impressions + row.impressions,
    });
  }
  return [...sums.values()].sort(byClicks).slice(0, limit);
}

/** Page 1 ends at position 10; from 8 to 20 a little work can move a search onto it or up it. */
const almostRange = { from: 8, to: 20 } as const;

/** Searches at positions 8 to 20, the most seen first: the easiest to win. */
export function almostPageOne(rows: readonly SearchRow[], limit: number): SearchRow[] {
  return rows
    .filter(
      (row) =>
        row.position !== null && row.position >= almostRange.from && row.position <= almostRange.to,
    )
    .sort((a, b) => b.impressions - a.impressions || a.key.localeCompare(b.key))
    .slice(0, limit);
}

/** One source's search numbers as the morning brief's AI sees them. */
export interface BriefSeoSource {
  readonly source: SeoSource;
  readonly sample: boolean;
  readonly last28Days: {
    readonly clicks: number;
    readonly impressions: number;
    readonly averagePosition: number | null;
  };
  /** Against the 28 days before, in whole percent; null when there was nothing before. */
  readonly changePercent: { readonly clicks: number | null; readonly impressions: number | null };
  readonly almostPageOne: readonly {
    readonly search: string;
    readonly position: number;
    readonly impressions: number;
  }[];
}

const briefAlmost = 5;
const oneDecimal = (n: number): number => Math.round(n * 10) / 10;

/** The brief's SEO lines: each source that has numbers, the rest left out. */
export function briefSeo(reports: readonly SeoReport[]): BriefSeoSource[] {
  return reports.flatMap((report) => {
    if (!report.result.ok) return [];
    const { current, previous, queries } = report.result.value;
    return [
      {
        source: report.source,
        sample: report.sample,
        last28Days: {
          clicks: current.clicks,
          impressions: current.impressions,
          averagePosition: current.position === null ? null : oneDecimal(current.position),
        },
        changePercent: {
          clicks: percentChange(current.clicks, previous.clicks),
          impressions: percentChange(current.impressions, previous.impressions),
        },
        almostPageOne: almostPageOne(queries, briefAlmost).map((row) => ({
          search: row.key,
          position: oneDecimal(row.position ?? 0),
          impressions: row.impressions,
        })),
      },
    ];
  });
}
