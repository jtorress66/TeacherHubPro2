import type { Kysely } from 'kysely';

/**
 * The language AI wrote a saved deck, rubric or lesson plan in, so pages can mark it for screen
 * readers when it differs from the page's own (WCAG 3.1.2). Empty for teacher-written ones.
 */
const tables = ['presentations', 'rubrics', 'lesson_plans'] as const;

export async function up(db: Kysely<unknown>): Promise<void> {
  for (const table of tables) {
    await db.schema.alterTable(table).addColumn('language', 'text').execute();
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of tables) {
    await db.schema.alterTable(table).dropColumn('language').execute();
  }
}
