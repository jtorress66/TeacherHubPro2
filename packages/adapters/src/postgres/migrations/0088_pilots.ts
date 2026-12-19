import { sql, type Kysely } from 'kysely';

/**
 * Structured pilots (TeacherHubPro 2.0 step 3.4): a school's pilot with its dates, classes and
 * goals, and the end-of-pilot report frozen when it finishes. Counts only: no student is named.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('pilots')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('name', 'text', (c) => c.notNull())
    .addColumn('start_date', 'date', (c) => c.notNull())
    .addColumn('end_date', 'date', (c) => c.notNull())
    .addColumn('class_ids', 'jsonb', (c) => c.notNull())
    .addColumn('goals', 'jsonb', (c) => c.notNull())
    .addColumn('lesson', 'text')
    .addColumn('report', 'jsonb')
    .addColumn('finished_at', 'timestamptz')
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .addColumn('updated_at', 'timestamptz', (c) => c.notNull())
    .addCheckConstraint('pilots_dates_check', sql`end_date > start_date`)
    .execute();
  await db.schema
    .createIndex('pilots_school_idx')
    .on('pilots')
    .columns(['school_id', 'created_at'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('pilots').execute();
}
