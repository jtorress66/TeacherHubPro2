import { sql, type Kysely } from 'kysely';

/**
 * Family cards (TeacherHubPro 2.0 step 2.8): one standard of a class explained for families,
 * with a home activity and the teacher's checked translations. One card per class and standard;
 * gone with the class. Families see a card only while `shared_at` is set.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('family_cards')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('class_id', 'text', (c) => c.notNull().references('classes.id').onDelete('cascade'))
    .addColumn('standard', 'text', (c) => c.notNull())
    .addColumn('language', 'text', (c) => c.notNull())
    .addColumn('title', 'text', (c) => c.notNull())
    .addColumn('meaning', 'text', (c) => c.notNull())
    .addColumn('steps', 'jsonb', (c) => c.notNull())
    .addColumn('minutes', 'integer', (c) => c.notNull().check(sql`minutes between 5 and 30`))
    .addColumn('translations', 'jsonb')
    .addColumn('shared_at', 'timestamptz')
    .addColumn('updated_at', 'timestamptz', (c) => c.notNull())
    .addUniqueConstraint('family_cards_class_standard_key', ['class_id', 'standard'])
    .execute();
  await db.schema
    .createIndex('family_cards_school_idx')
    .on('family_cards')
    .column('school_id')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('family_cards').execute();
}
