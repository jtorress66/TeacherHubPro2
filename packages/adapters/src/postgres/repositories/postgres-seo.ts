import type { Kysely } from 'kysely';
import { z } from 'zod';
import {
  seoSourceErrors,
  type LocalDate,
  type Result,
  type SearchPerformance,
  type SeoReport,
  type SeoSource,
  type SeoSourceError,
} from '@thp/domain';
import type { SeoReportRepository } from '@thp/ports';
import type { Database } from '../schema.ts';

const totals = z.object({
  clicks: z.number(),
  impressions: z.number(),
  position: z.number().nullable(),
});
const row = totals.extend({ key: z.string() });
const stored = z.union([
  z.object({
    ok: z.literal(true),
    value: z.object({
      current: totals,
      previous: totals,
      queries: z.array(row),
      pages: z.array(row),
    }),
  }),
  z.object({ ok: z.literal(false), error: z.enum(seoSourceErrors) }),
]);

/** A stored result as written; one that no longer reads is shown as a service that failed. */
const toResult = (json: unknown): Result<SearchPerformance, SeoSourceError> => {
  const parsed = stored.safeParse(json);
  return parsed.success ? parsed.data : { ok: false, error: 'unavailable' };
};

export class PostgresSeoReportRepository implements SeoReportRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async save(report: SeoReport): Promise<void> {
    const values = {
      fetched_at: report.fetchedAt,
      sample: report.sample,
      result: JSON.stringify(report.result),
    };
    await this.db
      .insertInto('seo_reports')
      .values({ source: report.source, day: report.day, ...values })
      .onConflict((oc) => oc.columns(['source', 'day']).doUpdateSet(values))
      .execute();
  }

  async latest(source: SeoSource): Promise<SeoReport | null> {
    const found = await this.db
      .selectFrom('seo_reports')
      .selectAll()
      .where('source', '=', source)
      .orderBy('day', 'desc')
      .limit(1)
      .executeTakeFirst();
    if (found === undefined) return null;
    return {
      source,
      day: found.day as LocalDate,
      fetchedAt: found.fetched_at,
      sample: found.sample,
      result: toResult(found.result),
    };
  }
}
