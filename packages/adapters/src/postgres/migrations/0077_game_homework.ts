import { sql, type Kysely } from 'kysely';

/**
 * Games set as homework for their class, due at a date and time; closed by the teacher when they
 * choose. Each play also keeps which game items it missed (item numbers only, never answers) for
 * the homework's "most missed" list; plays saved earlier have none.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('game_homework')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('game_id', 'text', (c) => c.notNull().references('games.id').onDelete('cascade'))
    .addColumn('class_id', 'text', (c) => c.notNull().references('classes.id').onDelete('cascade'))
    .addColumn('teacher_id', 'text', (c) => c.notNull().references('users.id'))
    .addColumn('assigned_at', 'timestamptz', (c) => c.notNull())
    .addColumn('due_at', 'timestamptz', (c) => c.notNull())
    .addColumn('closed_at', 'timestamptz')
    .addCheckConstraint('game_homework_due_check', sql`due_at > assigned_at`)
    .execute();
  await db.schema
    .createIndex('game_homework_game_idx')
    .on('game_homework')
    .columns(['school_id', 'game_id'])
    .execute();
  await db.schema
    .createIndex('game_homework_class_idx')
    .on('game_homework')
    .columns(['school_id', 'class_id', 'due_at'])
    .execute();

  await db.schema
    .alterTable('game_plays')
    .addColumn('missed', sql`integer[]`, (c) => c.check(sql`0 <= all (missed)`))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('game_plays').dropColumn('missed').execute();
  await db.schema.dropTable('game_homework').execute();
}
