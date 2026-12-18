import { sql, type Kysely } from 'kysely';

/**
 * The growth coach (TeacherHubPro 2.0 step 3.2): a teacher's own goals, lesson reflections with
 * the AI coach's reply, and reviews of their lesson plans. Private to the teacher who wrote
 * them; gone with the teacher's account.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('growth_goals')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('owner_id', 'text', (c) => c.notNull().references('users.id').onDelete('cascade'))
    .addColumn('title', 'text', (c) => c.notNull())
    .addColumn('focus', 'text', (c) => c.notNull())
    .addColumn('target_date', 'date')
    .addColumn('status', 'text', (c) =>
      c.notNull().check(sql`status in ('active', 'achieved', 'set_aside')`),
    )
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .addColumn('updated_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('growth_goals_owner_idx')
    .on('growth_goals')
    .columns(['school_id', 'owner_id', 'created_at'])
    .execute();

  await db.schema
    .createTable('reflections')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('owner_id', 'text', (c) => c.notNull().references('users.id').onDelete('cascade'))
    .addColumn('lesson_plan_id', 'text', (c) =>
      c.references('lesson_plans.id').onDelete('set null'),
    )
    .addColumn('goal_id', 'text', (c) => c.references('growth_goals.id').onDelete('set null'))
    .addColumn('went_well', 'text', (c) => c.notNull())
    .addColumn('didnt', 'text', (c) => c.notNull())
    .addColumn('try_next', 'text', (c) => c.notNull())
    .addColumn('language', 'text', (c) => c.notNull())
    .addColumn('coaching_status', 'text', (c) =>
      c.notNull().check(sql`coaching_status in ('waiting', 'ready', 'failed')`),
    )
    .addColumn('coaching', 'jsonb')
    .addColumn('ideas', 'jsonb', (c) => c.notNull())
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .addColumn('updated_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('reflections_owner_idx')
    .on('reflections')
    .columns(['school_id', 'owner_id', 'created_at'])
    .execute();

  await db.schema
    .createTable('material_reviews')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('owner_id', 'text', (c) => c.notNull().references('users.id').onDelete('cascade'))
    .addColumn('lesson_plan_id', 'text', (c) =>
      c.notNull().references('lesson_plans.id').onDelete('cascade'),
    )
    .addColumn('plan_title', 'text', (c) => c.notNull())
    .addColumn('language', 'text', (c) => c.notNull())
    .addColumn('content', 'jsonb', (c) => c.notNull())
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('material_reviews_owner_idx')
    .on('material_reviews')
    .columns(['school_id', 'owner_id', 'created_at'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('material_reviews').execute();
  await db.schema.dropTable('reflections').execute();
  await db.schema.dropTable('growth_goals').execute();
}
