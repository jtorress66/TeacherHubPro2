import { sql, type Kysely } from 'kysely';
import {
  briefTargets,
  briefWritingTimeoutMs,
  businessTimeZone,
  quoteInterests,
  quoteRoles,
  quoteWaitDays,
  redactContact,
  subscriptionStatuses,
  type BriefAction,
  type BriefStatus,
  type BusinessBrief,
  type LeadScore,
  type LeadSource,
  type LocalDate,
  type SubscriptionStatus,
} from '@thp/domain';
import type {
  AiSpendLedger,
  BriefBlog,
  BusinessBriefRepository,
  BusinessMetrics,
  BusinessPeriod,
  BusinessSnapshot,
} from '@thp/ports';
import type { Database } from '../schema.ts';

/** "YYYY-MM-DD HH:MM" in Puerto Rico time. */
const inBusinessTime = (instant: Date): string =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: businessTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instant);

const isAction = (value: unknown): value is BriefAction => {
  if (typeof value !== 'object' || value === null) return false;
  const { title, why, target } = value as Record<string, unknown>;
  return (
    typeof title === 'string' &&
    typeof why === 'string' &&
    briefTargets.some((known) => known === target)
  );
};

const toBrief = (row: {
  day: string;
  status: string;
  summary: string;
  actions: unknown;
  cost_micros: string;
  updated_at: Date;
}): BusinessBrief => ({
  day: row.day as LocalDate,
  status: row.status as BriefStatus,
  summary: row.summary,
  actions: Array.isArray(row.actions) ? row.actions.filter(isAction) : [],
  costMicros: Number(row.cost_micros),
  updatedAt: row.updated_at,
});

export class PostgresBusinessBriefRepository implements BusinessBriefRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findByDay(day: LocalDate): Promise<BusinessBrief | null> {
    const row = await this.db
      .selectFrom('business_briefs')
      .selectAll()
      .where('day', '=', day)
      .executeTakeFirst();
    return row === undefined ? null : toBrief(row);
  }

  async listRecent(limit: number): Promise<readonly BusinessBrief[]> {
    const rows = await this.db
      .selectFrom('business_briefs')
      .selectAll()
      .orderBy('day', 'desc')
      .limit(limit)
      .execute();
    return rows.map(toBrief);
  }

  async request(day: LocalDate, now: Date): Promise<'requested' | 'exists'> {
    const row = await this.db
      .insertInto('business_briefs')
      .values({
        day,
        status: 'requested',
        summary: '',
        actions: '[]',
        cost_micros: 0,
        updated_at: now,
      })
      .onConflict((oc) =>
        oc
          .column('day')
          .doUpdateSet({ status: 'requested', updated_at: now })
          .where('business_briefs.status', '=', 'failed'),
      )
      .returning('day')
      .executeTakeFirst();
    return row === undefined ? 'exists' : 'requested';
  }

  async claim(day: LocalDate, now: Date): Promise<boolean> {
    const staleBefore = new Date(now.getTime() - briefWritingTimeoutMs);
    const row = await this.db
      .insertInto('business_briefs')
      .values({
        day,
        status: 'writing',
        summary: '',
        actions: '[]',
        cost_micros: 0,
        updated_at: now,
      })
      .onConflict((oc) =>
        oc
          .column('day')
          .doUpdateSet({ status: 'writing', updated_at: now })
          .where((eb) =>
            eb.or([
              eb('business_briefs.status', 'in', ['requested', 'failed']),
              eb.and([
                eb('business_briefs.status', '=', 'writing'),
                eb('business_briefs.updated_at', '<', staleBefore),
              ]),
            ]),
          ),
      )
      .returning('day')
      .executeTakeFirst();
    return row !== undefined;
  }

  async finish(
    day: LocalDate,
    brief: { summary: string; actions: readonly BriefAction[]; costMicros: number },
    now: Date,
  ): Promise<void> {
    await this.db
      .updateTable('business_briefs')
      .set({
        status: 'ready',
        summary: brief.summary,
        actions: JSON.stringify(brief.actions),
        cost_micros: brief.costMicros,
        updated_at: now,
      })
      .where('day', '=', day)
      .execute();
  }

  async fail(day: LocalDate, costMicros: number, now: Date): Promise<void> {
    await this.db
      .updateTable('business_briefs')
      .set({ status: 'failed', cost_micros: costMicros, updated_at: now })
      .where('day', '=', day)
      .execute();
  }
}

export class PostgresAiSpendLedger implements AiSpendLedger {
  constructor(private readonly db: Kysely<Database>) {}

  async record(entry: {
    month: string;
    feature: string;
    costMicros: number;
    at: Date;
  }): Promise<void> {
    await this.db
      .insertInto('ai_spend')
      .values({
        month: entry.month,
        feature: entry.feature,
        cost_micros: entry.costMicros,
        at: entry.at,
      })
      .execute();
  }

  async spentInMonth(month: string): Promise<number> {
    const row = await this.db
      .selectFrom('ai_spend')
      .select((eb) => eb.fn.coalesce(eb.fn.sum<string>('cost_micros'), sql<string>`0`).as('total'))
      .where('month', '=', month)
      .executeTakeFirstOrThrow();
    return Number(row.total);
  }
}

const dayMs = 24 * 60 * 60 * 1000;
const maxListed = 20;

/**
 * The platform's numbers for the morning brief, straight from the tables. It reads schools,
 * users, subscriptions, leads (no names, emails or phones), application counts and chat
 * questions, and never a student table.
 */
export class PostgresBusinessMetrics implements BusinessMetrics {
  constructor(private readonly db: Kysely<Database>) {}

  async snapshot(now: Date): Promise<BusinessSnapshot> {
    const dayAgo = new Date(now.getTime() - dayMs);
    const weekAgo = new Date(now.getTime() - 7 * dayMs);
    const weekAhead = new Date(now.getTime() + 7 * dayMs);
    const [
      lastDay,
      lastWeek,
      totals,
      subscriptions,
      trialsEndingSoon,
      quotesWaiting,
      newLeads,
      chatQuestions,
      blog,
    ] = await Promise.all([
      this.period(dayAgo, now),
      this.period(weekAgo, now),
      this.totals(),
      this.subscriptions(),
      this.trialsEnding(now, weekAhead),
      this.quotesWaiting(now),
      this.leads(dayAgo, now),
      this.visitorQuestions(dayAgo, maxListed, now),
      this.blog(now),
    ]);
    return {
      lastDay,
      lastWeek,
      totals,
      subscriptions,
      trialsEndingSoon,
      quotesWaiting,
      newLeads,
      chatQuestions,
      blog,
    };
  }

  /** The assistant's drafts no one approved yet, and the next scheduled post. */
  private async blog(now: Date): Promise<BriefBlog> {
    const { db } = this;
    const [draftsWaiting, next] = await Promise.all([
      this.count(
        db
          .selectFrom('blog_posts')
          .select((eb) => eb.fn.countAll().as('count'))
          .where('origin', '=', 'assistant')
          .where('scheduled_for', 'is', null)
          .where((eb) =>
            eb.not(
              eb.exists(
                eb
                  .selectFrom('blog_translations')
                  .select('post_id')
                  .whereRef('blog_translations.post_id', '=', 'blog_posts.id')
                  .where('blog_translations.status', '=', 'published'),
              ),
            ),
          )
          .executeTakeFirst(),
      ),
      db
        .selectFrom('blog_posts')
        .select((eb) => eb.fn.min('scheduled_for').as('next'))
        .where('scheduled_for', '>', now)
        .executeTakeFirst(),
    ]);
    const nextAt = next?.next ?? null;
    return { draftsWaiting, nextPostAt: nextAt === null ? null : inBusinessTime(nextAt) };
  }

  private async count(
    query: Promise<{ count: string | number | bigint } | undefined>,
  ): Promise<number> {
    return Number((await query)?.count ?? 0);
  }

  private async period(from: Date, to: Date): Promise<BusinessPeriod> {
    const { db } = this;
    const samples = db.selectFrom('sample_schools').select('school_id');
    const [signups, newSchools, sampleSchools, leads, applications, chats] = await Promise.all([
      this.count(
        db
          .selectFrom('users')
          .select((eb) => eb.fn.countAll().as('count'))
          .where('created_at', '>', from)
          .where('created_at', '<=', to)
          .where('school_id', 'not in', samples)
          .executeTakeFirst(),
      ),
      this.count(
        db
          .selectFrom('schools')
          .select((eb) => eb.fn.countAll().as('count'))
          .where('created_at', '>', from)
          .where('created_at', '<=', to)
          .where('id', 'not in', samples)
          .executeTakeFirst(),
      ),
      this.count(
        db
          .selectFrom('sample_schools')
          .select((eb) => eb.fn.countAll().as('count'))
          .where('started_at', '>', from)
          .where('started_at', '<=', to)
          .executeTakeFirst(),
      ),
      this.count(
        db
          .selectFrom('leads')
          .select((eb) => eb.fn.countAll().as('count'))
          .where('received_at', '>', from)
          .where('received_at', '<=', to)
          .executeTakeFirst(),
      ),
      this.count(
        db
          .selectFrom('applications')
          .select((eb) => eb.fn.countAll().as('count'))
          .where('submitted_at', '>', from)
          .where('submitted_at', '<=', to)
          .executeTakeFirst(),
      ),
      this.count(
        db
          .selectFrom('chat_sessions')
          .select((eb) => eb.fn.countAll().as('count'))
          .where('started_at', '>', from)
          .where('started_at', '<=', to)
          .executeTakeFirst(),
      ),
    ]);
    return { signups, newSchools, sampleSchools, leads, applications, chats };
  }

  private async totals(): Promise<{ schools: number; teachers: number }> {
    const samples = this.db.selectFrom('sample_schools').select('school_id');
    const [schools, teachers] = await Promise.all([
      this.count(
        this.db
          .selectFrom('schools')
          .select((eb) => eb.fn.countAll().as('count'))
          .where('id', 'not in', samples)
          .executeTakeFirst(),
      ),
      this.count(
        this.db
          .selectFrom('users')
          .select((eb) => eb.fn.countAll().as('count'))
          .where('role', '=', 'teacher')
          .where('school_id', 'not in', samples)
          .executeTakeFirst(),
      ),
    ]);
    return { schools, teachers };
  }

  private async subscriptions(): Promise<Record<SubscriptionStatus, number>> {
    const rows = await this.db
      .selectFrom('subscriptions')
      .select(['status', (eb) => eb.fn.countAll().as('count')])
      .groupBy('status')
      .execute();
    return Object.fromEntries(
      subscriptionStatuses.map((status) => [
        status,
        Number(rows.find((row) => row.status === status)?.count ?? 0),
      ]),
    ) as Record<SubscriptionStatus, number>;
  }

  private trialsEnding(from: Date, to: Date): Promise<number> {
    return this.count(
      this.db
        .selectFrom('subscriptions')
        .select((eb) => eb.fn.countAll().as('count'))
        .where('status', '=', 'trialing')
        .where('trial_ends_at', '>', from)
        .where('trial_ends_at', '<=', to)
        .executeTakeFirst(),
    );
  }

  /** Quote leads (see isQuoteLead) still "new" after `quoteWaitDays`. */
  private quotesWaiting(now: Date): Promise<number> {
    const before = new Date(now.getTime() - quoteWaitDays * dayMs);
    return this.count(
      this.db
        .selectFrom('leads')
        .select((eb) => eb.fn.countAll().as('count'))
        .where('status', '=', 'new')
        .where('source', '<>', 'signup')
        .where('received_at', '<=', before)
        .where((eb) =>
          eb.or([eb('interest', 'in', [...quoteInterests]), eb('role', 'in', [...quoteRoles])]),
        )
        .executeTakeFirst(),
    );
  }

  private async leads(from: Date, to: Date): Promise<BusinessSnapshot['newLeads']> {
    const rows = await this.db
      .selectFrom('leads')
      .select(['organization', 'role', 'interest', 'score', 'source'])
      .where('received_at', '>', from)
      .where('received_at', '<=', to)
      .orderBy('received_at', 'desc')
      .limit(maxListed)
      .execute();
    return rows.map((row) => ({
      organization: row.organization === null ? null : redactContact(row.organization),
      role: row.role,
      interest: row.interest,
      score: row.score as LeadScore,
      source: row.source as LeadSource,
    }));
  }

  async visitorQuestions(since: Date, limit: number, until?: Date): Promise<readonly string[]> {
    let select = this.db.selectFrom('chat_turns').select('message').where('sent_at', '>', since);
    if (until !== undefined) select = select.where('sent_at', '<=', until);
    const rows = await select.orderBy('sent_at', 'desc').limit(limit).execute();
    return rows.map((row) => redactContact(row.message)).filter((text) => text !== '');
  }
}
