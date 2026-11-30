import type { Kysely } from 'kysely';

/** A school's lunch menu: one row per school day with a lunch, and its one menu PDF. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('lunch_days')
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id').onDelete('cascade'))
    .addColumn('date', 'date', (c) => c.notNull())
    .addColumn('menu', 'text', (c) => c.notNull())
    .addColumn('allergy_notes', 'text')
    .addPrimaryKeyConstraint('lunch_days_pk', ['school_id', 'date'])
    .execute();

  await db.schema
    .createTable('lunch_menu_pdfs')
    .addColumn('school_id', 'text', (c) =>
      c.primaryKey().references('schools.id').onDelete('cascade'),
    )
    .addColumn('file_name', 'text', (c) => c.notNull())
    .addColumn('size', 'integer', (c) => c.notNull())
    .addColumn('uploaded_at', 'timestamptz', (c) => c.notNull())
    .addColumn('key', 'text', (c) => c.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('lunch_menu_pdfs').execute();
  await db.schema.dropTable('lunch_days').execute();
}
