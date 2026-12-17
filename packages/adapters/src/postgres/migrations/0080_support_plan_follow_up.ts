import { sql, type Kysely } from 'kysely';

/**
 * "Did it work?" (TeacherHubPro 2.0 step 2.5): each plan keeps its students' scores when it was
 * approved (null on plans approved earlier), the assignment linked as its follow-up check, and
 * the outcome the teacher recorded.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('support_plans')
    .addColumn('baseline', 'jsonb')
    .addColumn('follow_up_assignment_id', 'text', (c) =>
      c.references('assignments.id').onDelete('set null'),
    )
    .addColumn('outcome', 'text', (c) =>
      c.check(sql`outcome in ('worked', 'partly', 'not_worked')`),
    )
    .addColumn('outcome_note', 'text')
    .addColumn('outcome_at', 'timestamptz')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('support_plans')
    .dropColumn('outcome_at')
    .dropColumn('outcome_note')
    .dropColumn('outcome')
    .dropColumn('follow_up_assignment_id')
    .dropColumn('baseline')
    .execute();
}
