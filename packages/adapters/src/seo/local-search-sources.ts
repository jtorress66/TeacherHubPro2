import {
  err,
  ok,
  type Result,
  type SearchPerformance,
  type SearchRow,
  type SeoSource,
  type SeoSourceError,
} from '@thp/domain';
import type { SearchPerformanceSource } from '@thp/ports';

// Stand-ins for Google Search Console and Bing Webmaster Tools: made-up numbers for local work,
// tests and the demo (marked as sample, so every screen labels them), and an engine whose key
// was never set.

const site = 'https://teacherhubpro.com';

const sampleQueries: readonly (readonly [string, number, number, number])[] = [
  ['teacherhubpro', 48, 210, 1.3],
  ['ai lesson planner', 12, 1640, 11.2],
  ['plan de clases con ia', 9, 980, 9.6],
  ['planificador de lecciones', 6, 720, 14.8],
  ['free printable worksheets', 4, 2350, 18.4],
  ['estándares de puerto rico', 3, 410, 7.1],
  ['report card generator', 2, 530, 23.5],
];

const samplePages: readonly (readonly [string, number, number, number])[] = [
  [`${site}/en`, 41, 1900, 4.2],
  [`${site}/es`, 22, 1210, 6.8],
  [`${site}/en/resources`, 9, 2600, 12.9],
  [`${site}/es/blog`, 5, 870, 10.4],
  [`${site}/en/pricing`, 3, 340, 8.7],
];

const rowsOf = (
  rows: readonly (readonly [string, number, number, number])[],
  withPositions: boolean,
): SearchRow[] =>
  rows.map(([key, clicks, impressions, position]) => ({
    key,
    clicks,
    impressions,
    position: withPositions ? position : null,
  }));

export interface SampleSearchSourceOptions {
  /** Answers as if the key were refused, for the not-allowed screens. */
  readonly refuse?: boolean;
}

/** The same made-up numbers every day. Bing's have no positions, like the real adapter's. */
export class SampleSearchSource implements SearchPerformanceSource {
  readonly sample = true;

  constructor(
    readonly source: SeoSource,
    private readonly options: SampleSearchSourceOptions = {},
  ) {}

  performance(): Promise<Result<SearchPerformance, SeoSourceError>> {
    if (this.options.refuse === true) return Promise.resolve(err('unauthorized'));
    const google = this.source === 'google';
    const scale = google ? 1 : 0.25;
    const scaled = (rows: SearchRow[]): SearchRow[] =>
      rows.map((row) => ({
        ...row,
        clicks: Math.round(row.clicks * scale),
        impressions: Math.round(row.impressions * scale),
      }));
    return Promise.resolve(
      ok({
        current: {
          clicks: Math.round(84 * scale),
          impressions: Math.round(6840 * scale),
          position: google ? 12.6 : null,
        },
        previous: {
          clicks: Math.round(61 * scale),
          impressions: Math.round(5120 * scale),
          position: google ? 14.1 : null,
        },
        queries: scaled(rowsOf(sampleQueries, google)),
        pages: scaled(rowsOf(samplePages, google)),
      }),
    );
  }
}

/** A search engine whose key is not set: the SEO page says "Not connected". */
export class UnconnectedSearchSource implements SearchPerformanceSource {
  readonly sample = false;

  constructor(readonly source: SeoSource) {}

  performance(): Promise<Result<SearchPerformance, SeoSourceError>> {
    return Promise.resolve(err('not_connected'));
  }
}
