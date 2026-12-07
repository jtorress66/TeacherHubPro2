import { sql, type Kysely } from 'kysely';

/**
 * Business health: each week's numbers as last read (what customers paid, the Claude and Bunny
 * costs, and where each came from), the Bunny month-to-date bill read once a day, and the
 * founder's fixed monthly costs. None of it belongs to a school.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('business_health_weeks')
    .addColumn('week', 'date', (c) => c.primaryKey())
    .addColumn('gross_cents', 'bigint')
    .addColumn('fee_cents', 'bigint')
    .addColumn('refund_cents', 'bigint')
    .addColumn('claude_cents', 'bigint')
    .addColumn('bunny_cents', 'bigint')
    .addColumn('income_status', 'text', (c) => c.notNull())
    .addColumn('claude_status', 'text', (c) => c.notNull())
    .addColumn('bunny_status', 'text', (c) => c.notNull())
    .addColumn('updated_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createTable('bill_readings')
    .addColumn('day', 'date', (c) => c.primaryKey())
    .addColumn('month_cents', 'bigint', (c) => c.notNull())
    .execute();
  await db.schema
    .createTable('fixed_costs')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('name', 'text', (c) => c.notNull())
    .addColumn('monthly_cents', 'bigint', (c) => c.notNull().check(sql`monthly_cents >= 0`))
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('fixed_costs').execute();
  await db.schema.dropTable('bill_readings').execute();
  await db.schema.dropTable('business_health_weeks').execute();
}
