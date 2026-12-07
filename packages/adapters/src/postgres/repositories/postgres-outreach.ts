import type { Kysely, Selectable } from 'kysely';
import {
  languages,
  outreachStatuses,
  type Language,
  type LeadId,
  type OutreachLetter,
  type OutreachStatus,
} from '@thp/domain';
import type { OutreachLetterRepository } from '@thp/ports';
import { oneOf } from '../mappers/columns.ts';
import type { Database, OutreachLettersTable } from '../schema.ts';

const fromRow = (row: Selectable<OutreachLettersTable>): OutreachLetter => ({
  id: row.id,
  leadId: row.lead_id as LeadId,
  status: oneOf<OutreachStatus>(outreachStatuses, row.status, 'outreach_letters.status'),
  language: oneOf<Language>(languages, row.language, 'outreach_letters.language'),
  subject: row.subject,
  body: row.body,
  createdAt: row.created_at,
  closedAt: row.closed_at,
});

export class PostgresOutreachLetterRepository implements OutreachLetterRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async save(letter: OutreachLetter): Promise<void> {
    const row = {
      id: letter.id,
      lead_id: letter.leadId,
      status: letter.status,
      language: letter.language,
      subject: letter.subject,
      body: letter.body,
      created_at: letter.createdAt,
      closed_at: letter.closedAt,
    };
    await this.db
      .insertInto('outreach_letters')
      .values(row)
      .onConflict((conflict) =>
        conflict.column('id').doUpdateSet({
          status: row.status,
          language: row.language,
          subject: row.subject,
          body: row.body,
          closed_at: row.closed_at,
        }),
      )
      .execute();
  }

  async findById(id: string): Promise<OutreachLetter | null> {
    const row = await this.db
      .selectFrom('outreach_letters')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : fromRow(row);
  }

  async latestForLeads(leadIds: readonly LeadId[]): Promise<readonly OutreachLetter[]> {
    if (leadIds.length === 0) return [];
    const rows = await this.db
      .selectFrom('outreach_letters')
      .selectAll()
      .distinctOn('lead_id')
      .where('lead_id', 'in', [...leadIds])
      .orderBy('lead_id')
      .orderBy('created_at', 'desc')
      .execute();
    return rows.map(fromRow);
  }
}
