import type { Kysely, Selectable } from 'kysely';
import {
  languages,
  snippetFixStatuses,
  snippetReasons,
  type BlogPostId,
  type Language,
  type LocalDate,
  type SnippetFix,
  type SnippetFixStatus,
  type SnippetHold,
  type SnippetReason,
} from '@thp/domain';
import type { SnippetFixRepository } from '@thp/ports';
import { oneOf } from '../mappers/columns.ts';
import type { Database, SnippetFixesTable } from '../schema.ts';

const fromRow = (row: Selectable<SnippetFixesTable>): SnippetFix => ({
  id: row.id,
  postId: row.post_id as BlogPostId,
  locale: oneOf<Language>(languages, row.locale, 'snippet_fixes.locale'),
  path: row.path,
  currentTitle: row.current_title,
  currentDescription: row.current_description,
  title: row.title,
  description: row.description,
  why: row.why,
  reasons: row.reasons.map((r) => oneOf<SnippetReason>(snippetReasons, r, 'snippet_fixes.reasons')),
  status: oneOf<SnippetFixStatus>(snippetFixStatuses, row.status, 'snippet_fixes.status'),
  createdAt: row.created_at,
  decidedAt: row.decided_at,
});

export class PostgresSnippetFixRepository implements SnippetFixRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async saveAll(fixes: readonly SnippetFix[]): Promise<void> {
    if (fixes.length === 0) return;
    const rows = fixes.map((fix) => ({
      id: fix.id,
      post_id: fix.postId,
      locale: fix.locale,
      path: fix.path,
      current_title: fix.currentTitle,
      current_description: fix.currentDescription,
      title: fix.title,
      description: fix.description,
      why: fix.why,
      reasons: [...fix.reasons],
      status: fix.status,
      created_at: fix.createdAt,
      decided_at: fix.decidedAt,
    }));
    await this.db
      .insertInto('snippet_fixes')
      .values(rows)
      .onConflict((conflict) =>
        conflict.column('id').doUpdateSet((eb) => ({
          status: eb.ref('excluded.status'),
          decided_at: eb.ref('excluded.decided_at'),
        })),
      )
      .execute();
  }

  async findById(id: string): Promise<SnippetFix | null> {
    const row = await this.db
      .selectFrom('snippet_fixes')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : fromRow(row);
  }

  async listPending(): Promise<readonly SnippetFix[]> {
    const rows = await this.db
      .selectFrom('snippet_fixes')
      .selectAll()
      .where('status', '=', 'pending')
      .orderBy('created_at', 'asc')
      .orderBy('id', 'asc')
      .execute();
    return rows.map(fromRow);
  }

  async holds(since: Date): Promise<readonly SnippetHold[]> {
    const rows = await this.db
      .selectFrom('snippet_fixes')
      .select(['post_id', 'locale'])
      .where((eb) => eb.or([eb('status', '=', 'pending'), eb('decided_at', '>=', since)]))
      .execute();
    return rows.map((row) => ({
      postId: row.post_id as BlogPostId,
      locale: oneOf<Language>(languages, row.locale, 'snippet_fixes.locale'),
    }));
  }

  async lastRunAuditDay(): Promise<LocalDate | null> {
    const row = await this.db
      .selectFrom('snippet_fix_runs')
      .select('last_audit_day')
      .where('id', '=', 1)
      .executeTakeFirst();
    return row === undefined ? null : (row.last_audit_day as LocalDate);
  }

  async markRun(auditDay: LocalDate): Promise<void> {
    await this.db
      .insertInto('snippet_fix_runs')
      .values({ id: 1, last_audit_day: auditDay })
      .onConflict((conflict) => conflict.column('id').doUpdateSet({ last_audit_day: auditDay }))
      .execute();
  }
}
