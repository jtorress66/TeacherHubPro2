import { sql, type Kysely } from 'kysely';

/**
 * Curriculum map, part C: the standards a presentation teaches and the classes it is for, as its
 * teacher chose them. Presentations saved before have none. The choice goes with the presentation
 * and with the class. No student data.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('presentations')
    .addColumn('standards', 'jsonb', (c) => c.notNull().defaultTo(sql`'[]'::jsonb`))
    .execute();
  await db.schema
    .createTable('presentation_classes')
    .addColumn('presentation_id', 'text', (c) =>
      c.notNull().references('presentations.id').onDelete('cascade'),
    )
    .addColumn('class_id', 'text', (c) => c.notNull().references('classes.id').onDelete('cascade'))
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addPrimaryKeyConstraint('presentation_classes_pk', ['presentation_id', 'class_id'])
    .execute();
  await db.schema
    .createIndex('presentation_classes_class_idx')
    .on('presentation_classes')
    .columns(['school_id', 'class_id'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('presentation_classes').execute();
  await db.schema.alterTable('presentations').dropColumn('standards').execute();
}
