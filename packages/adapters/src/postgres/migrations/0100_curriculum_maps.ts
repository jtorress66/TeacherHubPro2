import type { Kysely } from 'kysely';

/**
 * Curriculum map, part A: which standards each class's map follows, and the ones its teacher
 * marked as taught. About the class's teaching only: no student data. Both go with the class.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('class_maps')
    .addColumn('class_id', 'text', (c) =>
      c.primaryKey().references('classes.id').onDelete('cascade'),
    )
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('standards_list', 'text', (c) => c.notNull())
    .addColumn('subject', 'text', (c) => c.notNull())
    .addColumn('grade', 'text', (c) => c.notNull())
    .addColumn('course', 'text')
    .execute();
  await db.schema
    .createIndex('class_maps_school_idx')
    .on('class_maps')
    .columns(['school_id'])
    .execute();
  await db.schema
    .createTable('class_taught_standards')
    .addColumn('class_id', 'text', (c) => c.notNull().references('classes.id').onDelete('cascade'))
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('code', 'text', (c) => c.notNull())
    .addColumn('taught_on', 'date', (c) => c.notNull())
    .addPrimaryKeyConstraint('class_taught_standards_pk', ['class_id', 'code'])
    .execute();
  await db.schema
    .createIndex('class_taught_standards_school_idx')
    .on('class_taught_standards')
    .columns(['school_id'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('class_taught_standards').execute();
  await db.schema.dropTable('class_maps').execute();
}
