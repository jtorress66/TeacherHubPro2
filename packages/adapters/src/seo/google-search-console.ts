import { importPKCS8, SignJWT } from 'jose';
import { z } from 'zod';
import {
  err,
  maxSeoRows,
  ok,
  type DateRange,
  type Result,
  type SearchPerformance,
  type SearchRow,
  type SearchTotals,
  type SeoSourceError,
  type SeoWindows,
} from '@thp/domain';
import type { Clock, SearchPerformanceSource } from '@thp/ports';

// Google Search Console's official API (searchAnalytics.query), signed in as a service account
// that a Search Console owner added to the property as a user. Read-only.

const tokenUrl = 'https://oauth2.googleapis.com/token';
const scope = 'https://www.googleapis.com/auth/webmasters.readonly';
const apiBase = 'https://searchconsole.googleapis.com/webmasters/v3/sites';
const timeoutMs = 20_000;

export interface GoogleSearchConsoleConfig {
  /** The service account's `client_email`, from its key file. */
  readonly clientEmail: string;
  /** The service account's `private_key` (PEM), from its key file. */
  readonly privateKey: string;
  /** The property, e.g. `sc-domain:teacherhubpro.com`. */
  readonly siteUrl: string;
  readonly clock: Clock;
}

class SourceFailure extends Error {
  constructor(readonly code: SeoSourceError) {
    super(code);
  }
}

const tokenReply = z.object({ access_token: z.string() });
const queryReply = z.object({
  rows: z
    .array(
      z.object({
        keys: z.array(z.string()).optional(),
        clicks: z.number(),
        impressions: z.number(),
        position: z.number(),
      }),
    )
    .optional(),
});
type QueryRow = NonNullable<z.infer<typeof queryReply>['rows']>[number];

/** The API: 403 means the service account was not added to the property, 404 no such property. */
const queryError = (status: number): SeoSourceError => {
  if (status === 401) return 'unauthorized';
  if (status === 403 || status === 404) return 'not_found';
  return 'unavailable';
};

/** The token endpoint answers 400 (invalid_grant) or 401 for a key it does not accept. */
const tokenError = (status: number): SeoSourceError =>
  status >= 400 && status < 500 ? 'unauthorized' : 'unavailable';

async function send(
  url: string,
  init: RequestInit,
  statusError: (status: number) => SeoSourceError,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch {
    throw new SourceFailure('unavailable');
  }
  if (!response.ok) throw new SourceFailure(statusError(response.status));
  return response.json().catch(() => {
    throw new SourceFailure('unavailable');
  });
}

const toRow = (row: QueryRow): SearchRow => ({
  key: row.keys?.[0] ?? '',
  clicks: row.clicks,
  impressions: row.impressions,
  position: row.position,
});

export class GoogleSearchConsole implements SearchPerformanceSource {
  readonly source = 'google';
  readonly sample = false;

  constructor(private readonly config: GoogleSearchConsoleConfig) {}

  async performance(windows: SeoWindows): Promise<Result<SearchPerformance, SeoSourceError>> {
    try {
      const token = await this.token();
      const query = (range: DateRange, dimension?: 'query' | 'page') =>
        this.query(token, range, dimension);
      const [current, previous, queries, pages] = await Promise.all([
        query(windows.current),
        query(windows.previous),
        query(windows.current, 'query'),
        query(windows.current, 'page'),
      ]);
      return ok({
        current: totals(current),
        previous: totals(previous),
        queries: queries.map(toRow),
        pages: pages.map(toRow),
      });
    } catch (error) {
      if (error instanceof SourceFailure) return err(error.code);
      throw error;
    }
  }

  /** A short-lived access token for the service account (JWT bearer grant). */
  private async token(): Promise<string> {
    let assertion: string;
    try {
      const key = await importPKCS8(this.config.privateKey, 'RS256');
      const issuedAt = Math.floor(this.config.clock.now().getTime() / 1000);
      assertion = await new SignJWT({ scope })
        .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
        .setIssuer(this.config.clientEmail)
        .setAudience(tokenUrl)
        .setIssuedAt(issuedAt)
        .setExpirationTime(issuedAt + 3600)
        .sign(key);
    } catch {
      throw new SourceFailure('unauthorized');
    }
    const reply = await send(
      tokenUrl,
      {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion,
        }).toString(),
      },
      tokenError,
    );
    const parsed = tokenReply.safeParse(reply);
    if (!parsed.success) throw new SourceFailure('unauthorized');
    return parsed.data.access_token;
  }

  private async query(
    token: string,
    range: DateRange,
    dimension?: 'query' | 'page',
  ): Promise<readonly QueryRow[]> {
    const body = {
      startDate: range.from,
      endDate: range.to,
      ...(dimension === undefined ? {} : { dimensions: [dimension], rowLimit: maxSeoRows }),
      dataState: 'final',
    };
    const url = `${apiBase}/${encodeURIComponent(this.config.siteUrl)}/searchAnalytics/query`;
    const reply = await send(
      url,
      {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      },
      queryError,
    );
    const parsed = queryReply.safeParse(reply);
    if (!parsed.success) throw new SourceFailure('unavailable');
    return parsed.data.rows ?? [];
  }
}

/** A query without dimensions answers one row of totals, or none when there were no searches. */
const totals = (rows: readonly QueryRow[]): SearchTotals => {
  const [row] = rows;
  return row === undefined
    ? { clicks: 0, impressions: 0, position: null }
    : { clicks: row.clicks, impressions: row.impressions, position: row.position };
};
