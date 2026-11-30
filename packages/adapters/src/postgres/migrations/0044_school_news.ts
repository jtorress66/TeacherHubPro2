import { sql, type Kysely } from 'kysely';

/** A school's announcements (to the whole school or one class) and its calendar of days. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('announcements')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id').onDelete('cascade'))
    // A class's posts go with the class; null is the whole school.
    .addColumn('class_id', 'text', (c) => c.references('classes.id').onDelete('cascade'))
    // The author may leave the school; their posts stay.
    .addColumn('author_id', 'text', (c) => c.notNull())
    .addColumn('title', 'text', (c) => c.notNull())
    .addColumn('body', 'text', (c) => c.notNull())
    .addColumn('email_families', 'boolean', (c) => c.notNull())
    .addColumn('posted_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('announcements_school_posted')
    .on('announcements')
    .columns(['school_id', 'posted_at'])
    .execute();

  await db.schema
    .createTable('school_events')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id').onDelete('cascade'))
    .addColumn('kind', 'text', (c) => c.notNull().check(sql`kind IN ('no_school', 'event')`))
    .addColumn('title', 'text', (c) => c.notNull())
    .addColumn('start_date', 'date', (c) => c.notNull())
    .addColumn('end_date', 'date', (c) => c.notNull())
    .addColumn('notes', 'text')
    .addColumn('created_by', 'text', (c) => c.notNull())
    .addCheckConstraint('school_events_order', sql`end_date >= start_date`)
    .execute();
  await db.schema
    .createIndex('school_events_school_start')
    .on('school_events')
    .columns(['school_id', 'start_date'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('school_events').execute();
  await db.schema.dropTable('announcements').execute();
}
