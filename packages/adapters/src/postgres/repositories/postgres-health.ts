import { sql, type Kysely, type Selectable } from 'kysely';
import {
  arrivalChannels,
  healthSourceStatuses,
  planIds,
  type ArrivalChannel,
  type BillReading,
  type FixedCost,
  type HealthSourceStatus,
  type HealthWeek,
  type LocalDate,
  type PlanId,
} from '@thp/domain';
import type { BusinessHealthRepository, ChannelCount, GrowthMetrics } from '@thp/ports';
import { oneOf } from '../mappers/columns.ts';
import type { BusinessHealthWeeksTable, Database } from '../schema.ts';

const centsOrNull = (value: string | null): number | null =>
  value === null ? null : Number(value);
const status = (value: string, column: string): HealthSourceStatus =>
  oneOf<HealthSourceStatus>(healthSourceStatuses, value, `business_health_weeks.${column}`);

function weekFromRow(row: Selectable<BusinessHealthWeeksTable>): HealthWeek {
  const gross = centsOrNull(row.gross_cents);
  return {
    week: row.week as LocalDate,
    income:
      gross === null
        ? null
        : {
            grossCents: gross,
            feeCents: centsOrNull(row.fee_cents) ?? 0,
            refundCents: centsOrNull(row.refund_cents) ?? 0,
          },
    claudeCents: centsOrNull(row.claude_cents),
    bunnyCents: centsOrNull(row.bunny_cents),
    sources: {
      income: status(row.income_status, 'income_status'),
      claude: status(row.claude_status, 'claude_status'),
      bunny: status(row.bunny_status, 'bunny_status'),
    },
    updatedAt: row.updated_at,
  };
}

export class PostgresBusinessHealthRepository implements BusinessHealthRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async saveWeek(week: HealthWeek): Promise<void> {
    const row = {
      week: week.week,
      gross_cents: week.income?.grossCents ?? null,
      fee_cents: week.income?.feeCents ?? null,
      refund_cents: week.income?.refundCents ?? null,
      claude_cents: week.claudeCents,
      bunny_cents: week.bunnyCents,
      income_status: week.sources.income,
      claude_status: week.sources.claude,
      bunny_status: week.sources.bunny,
      updated_at: week.updatedAt,
    };
    await this.db
      .insertInto('business_health_weeks')
      .values(row)
      .onConflict((conflict) => conflict.column('week').doUpdateSet(row))
      .execute();
  }

  async recentWeeks(limit: number): Promise<readonly HealthWeek[]> {
    const rows = await this.db
      .selectFrom('business_health_weeks')
      .selectAll()
      .orderBy('week', 'desc')
      .limit(limit)
      .execute();
    return rows.map(weekFromRow);
  }

  async lastRefreshedAt(): Promise<Date | null> {
    const row = await this.db
      .selectFrom('business_health_weeks')
      .select((eb) => eb.fn.max('updated_at').as('last'))
      .executeTakeFirst();
    return row?.last ?? null;
  }

  async saveBillReading(reading: BillReading): Promise<void> {
    await this.db
      .insertInto('bill_readings')
      .values({ day: reading.day, month_cents: reading.monthCents })
      .onConflict((conflict) =>
        conflict.column('day').doUpdateSet({ month_cents: reading.monthCents }),
      )
      .execute();
  }

  async billReadingsSince(day: LocalDate): Promise<readonly BillReading[]> {
    const rows = await this.db
      .selectFrom('bill_readings')
      .selectAll()
      .where('day', '>=', day)
      .orderBy('day')
      .execute();
    return rows.map((row) => ({ day: row.day as LocalDate, monthCents: Number(row.month_cents) }));
  }

  async listFixedCosts(): Promise<readonly FixedCost[]> {
    const rows = await this.db
      .selectFrom('fixed_costs')
      .selectAll()
      .orderBy('created_at')
      .orderBy('id')
      .execute();
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      monthlyCents: Number(row.monthly_cents),
      createdAt: row.created_at,
    }));
  }

  async saveFixedCost(cost: FixedCost): Promise<void> {
    const row = {
      id: cost.id,
      name: cost.name,
      monthly_cents: cost.monthlyCents,
      created_at: cost.createdAt,
    };
    await this.db
      .insertInto('fixed_costs')
      .values(row)
      .onConflict((conflict) => conflict.column('id').doUpdateSet(row))
      .execute();
  }

  async removeFixedCost(id: string): Promise<void> {
    await this.db.deleteFrom('fixed_costs').where('id', '=', id).execute();
  }

  async lastSentReport(): Promise<LocalDate | null> {
    const row = await this.db
      .selectFrom('health_reports')
      .select((eb) => eb.fn.max('week').as('week'))
      .executeTakeFirst();
    return (row?.week ?? null) as LocalDate | null;
  }

  async claimReport(week: LocalDate, at: Date): Promise<boolean> {
    const inserted = await this.db
      .insertInto('health_reports')
      .values({ week, sent_at: at })
      .onConflict((conflict) => conflict.column('week').doNothing())
      .executeTakeFirst();
    return Number(inserted.numInsertedOrUpdatedRows ?? 0) > 0;
  }
}

const channelOf = (value: string | null): ArrivalChannel | null =>
  value === null ? null : oneOf<ArrivalChannel>(arrivalChannels, value, 'leads.arrival_channel');

const counted = (rows: readonly { channel: string | null; count: string | number | bigint }[]) =>
  rows
    .map((row): ChannelCount => ({ channel: channelOf(row.channel), count: Number(row.count) }))
    .sort((a, b) => b.count - a.count);

/** Sign-ups and paying customers by channel, from the leads, users and subscriptions. */
export class PostgresGrowthMetrics implements GrowthMetrics {
  constructor(private readonly db: Kysely<Database>) {}

  async signupsByChannel(from: Date, to: Date): Promise<readonly ChannelCount[]> {
    const rows = await this.db
      .selectFrom('leads')
      .select((eb) => ['arrival_channel as channel', eb.fn.countAll<string>().as('count')])
      .where('source', '=', 'signup')
      .where('received_at', '>=', from)
      .where('received_at', '<', to)
      .groupBy('arrival_channel')
      .execute();
    return counted(rows);
  }

  async customersByChannel(): Promise<readonly ChannelCount[]> {
    const rows = await this.db
      .selectFrom('leads')
      .innerJoin('users', (join) => join.on(sql`lower(users.email)`, '=', sql`lower(leads.email)`))
      .innerJoin('subscriptions', 'subscriptions.owner_id', 'users.id')
      .select((eb) => [
        'leads.arrival_channel as channel',
        eb.fn.count<string>('leads.id').distinct().as('count'),
      ])
      .where('leads.source', '=', 'signup')
      .where('subscriptions.status', '=', 'active')
      .groupBy('leads.arrival_channel')
      .execute();
    return counted(rows);
  }

  async activeSubscriptions(): Promise<readonly { planId: PlanId; quantity: number }[]> {
    const rows = await this.db
      .selectFrom('subscriptions')
      .select(['plan_id', 'quantity'])
      .where('status', '=', 'active')
      .execute();
    return rows.map((row) => ({
      planId: oneOf<PlanId>(planIds, row.plan_id, 'subscriptions.plan_id'),
      quantity: row.quantity,
    }));
  }
}
