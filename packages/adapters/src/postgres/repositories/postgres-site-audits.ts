import type { Kysely } from 'kysely';
import { z } from 'zod';
import {
  seoIssues,
  seoSourceErrors,
  type LocalDate,
  type PageSpeedRow,
  type Result,
  type SeoSourceError,
  type SiteAudit,
  type SitePagesAudit,
  type SitemapError,
} from '@thp/domain';
import type { SiteAuditRepository } from '@thp/ports';
import type { Database } from '../schema.ts';

const storedPages = z.union([
  z.object({
    ok: z.literal(true),
    value: z.object({
      checked: z.number(),
      issues: z.array(z.object({ issue: z.enum(seoIssues), urls: z.array(z.string()) })),
    }),
  }),
  z.object({ ok: z.literal(false), error: z.literal('unavailable') }),
]);

const scores = z.object({
  performance: z.number(),
  seo: z.number(),
  lcpMs: z.number(),
  cls: z.number(),
});
const storedSpeed = z.union([
  z.object({
    ok: z.literal(true),
    value: z.array(z.object({ url: z.string(), scores: scores.nullable() })),
  }),
  z.object({ ok: z.literal(false), error: z.enum(seoSourceErrors) }),
]);

/** A stored part as written; one that no longer reads is shown as a service that failed. */
const pagesFrom = (json: unknown): Result<SitePagesAudit, SitemapError> => {
  const parsed = storedPages.safeParse(json);
  return parsed.success ? parsed.data : { ok: false, error: 'unavailable' };
};
const speedFrom = (json: unknown): Result<readonly PageSpeedRow[], SeoSourceError> => {
  const parsed = storedSpeed.safeParse(json);
  return parsed.success ? parsed.data : { ok: false, error: 'unavailable' };
};

export class PostgresSiteAuditRepository implements SiteAuditRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async save(audit: SiteAudit): Promise<void> {
    const values = {
      fetched_at: audit.fetchedAt,
      sample: audit.sample,
      pages: JSON.stringify(audit.pages),
      speed: JSON.stringify(audit.speed),
    };
    await this.db
      .insertInto('site_audits')
      .values({ day: audit.day, ...values })
      .onConflict((oc) => oc.column('day').doUpdateSet(values))
      .execute();
  }

  async latest(): Promise<SiteAudit | null> {
    const found = await this.db
      .selectFrom('site_audits')
      .selectAll()
      .orderBy('day', 'desc')
      .limit(1)
      .executeTakeFirst();
    if (found === undefined) return null;
    return {
      day: found.day as LocalDate,
      fetchedAt: found.fetched_at,
      sample: found.sample,
      pages: pagesFrom(found.pages),
      speed: speedFrom(found.speed),
    };
  }
}
