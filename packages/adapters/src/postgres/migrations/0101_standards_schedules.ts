import type { Kysely } from 'kysely';

/**
 * Curriculum map, part B: the month the school plans each standard for, one row for each list,
 * subject, grade and course; and the earlier standards a teacher chose to review with a class.
 * No student data. The reviews go with the class.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('standards_schedules')
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('map_key', 'text', (c) => c.notNull())
    .addColumn('standards_list', 'text', (c) => c.notNull())
    .addColumn('subject', 'text', (c) => c.notNull())
    .addColumn('grade', 'text', (c) => c.notNull())
    .addColumn('course', 'text')
    .addColumn('first_month', 'integer', (c) => c.notNull())
    .addColumn('months', 'jsonb', (c) => c.notNull())
    .addPrimaryKeyConstraint('standards_schedules_pk', ['school_id', 'map_key'])
    .execute();
  await db.schema
    .createTable('class_reviews')
    .addColumn('class_id', 'text', (c) => c.notNull().references('classes.id').onDelete('cascade'))
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('code', 'text', (c) => c.notNull())
    .addColumn('earlier_code', 'text', (c) => c.notNull())
    .addPrimaryKeyConstraint('class_reviews_pk', ['class_id', 'code', 'earlier_code'])
    .execute();
  await db.schema
    .createIndex('class_reviews_school_idx')
    .on('class_reviews')
    .columns(['school_id'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('class_reviews').execute();
  await db.schema.dropTable('standards_schedules').execute();
}
