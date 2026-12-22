import { sql, type Kysely } from 'kysely';

/** TeacherHubPro 2.0 for every school: on for new schools and turned on for those already here. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('schools')
    .alterColumn('preview_enabled', (c) => c.setDefault(true))
    .execute();
  await sql`update schools set preview_enabled = true`.execute(db);
}

/** New schools start without 2.0 again; schools already here keep what they have. */
export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('schools')
    .alterColumn('preview_enabled', (c) => c.setDefault(false))
    .execute();
}
