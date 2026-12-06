import type { Kysely, Selectable } from 'kysely';
import {
  inboxSenders,
  inboxStatuses,
  languages,
  type Email,
  type InboxDraft,
  type InboxMessage,
  type InboxMessageId,
  type InboxReply,
  type InboxSender,
  type InboxStatus,
  type Language,
} from '@thp/domain';
import type { InboxRepository } from '@thp/ports';
import { oneOf } from '../mappers/columns.ts';
import type { Database, InboxMessagesTable } from '../schema.ts';

const draftOf = (row: Selectable<InboxMessagesTable>): InboxDraft | null =>
  row.draft_language === null || row.draft_subject === null || row.draft_body === null
    ? null
    : {
        language: oneOf<Language>(languages, row.draft_language, 'inbox_messages.draft_language'),
        subject: row.draft_subject,
        body: row.draft_body,
      };

const replyOf = (row: Selectable<InboxMessagesTable>): InboxReply | null =>
  row.reply_language === null ||
  row.reply_subject === null ||
  row.reply_body === null ||
  row.replied_at === null
    ? null
    : {
        language: oneOf<Language>(languages, row.reply_language, 'inbox_messages.reply_language'),
        subject: row.reply_subject,
        body: row.reply_body,
        sentAt: row.replied_at,
      };

const fromRow = (row: Selectable<InboxMessagesTable>): InboxMessage => ({
  id: row.id as InboxMessageId,
  providerId: row.provider_id,
  fromEmail: row.from_email as Email,
  fromName: row.from_name,
  sender: oneOf<InboxSender>(inboxSenders, row.sender, 'inbox_messages.sender'),
  subject: row.subject,
  body: row.body,
  messageId: row.message_id,
  receivedAt: row.received_at,
  status: oneOf<InboxStatus>(inboxStatuses, row.status, 'inbox_messages.status'),
  draft: draftOf(row),
  reply: replyOf(row),
  closedAt: row.closed_at,
});

export class PostgresInboxRepository implements InboxRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async save(message: InboxMessage): Promise<void> {
    const row = {
      id: message.id,
      provider_id: message.providerId,
      from_email: message.fromEmail,
      from_name: message.fromName,
      sender: message.sender,
      subject: message.subject,
      body: message.body,
      message_id: message.messageId,
      received_at: message.receivedAt,
      status: message.status,
      draft_language: message.draft?.language ?? null,
      draft_subject: message.draft?.subject ?? null,
      draft_body: message.draft?.body ?? null,
      reply_language: message.reply?.language ?? null,
      reply_subject: message.reply?.subject ?? null,
      reply_body: message.reply?.body ?? null,
      replied_at: message.reply?.sentAt ?? null,
      closed_at: message.closedAt,
    };
    await this.db
      .insertInto('inbox_messages')
      .values(row)
      .onConflict((conflict) =>
        conflict.column('id').doUpdateSet({
          status: row.status,
          draft_language: row.draft_language,
          draft_subject: row.draft_subject,
          draft_body: row.draft_body,
          reply_language: row.reply_language,
          reply_subject: row.reply_subject,
          reply_body: row.reply_body,
          replied_at: row.replied_at,
          closed_at: row.closed_at,
        }),
      )
      .execute();
  }

  async findById(id: InboxMessageId): Promise<InboxMessage | null> {
    const row = await this.db
      .selectFrom('inbox_messages')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : fromRow(row);
  }

  async findByProviderId(providerId: string): Promise<InboxMessage | null> {
    const row = await this.db
      .selectFrom('inbox_messages')
      .selectAll()
      .where('provider_id', '=', providerId)
      .executeTakeFirst();
    return row === undefined ? null : fromRow(row);
  }

  async listOpen(): Promise<readonly InboxMessage[]> {
    const rows = await this.db
      .selectFrom('inbox_messages')
      .selectAll()
      .where('status', 'in', ['flagged', 'waiting', 'drafted'])
      .orderBy('received_at', 'asc')
      .orderBy('id', 'asc')
      .execute();
    return rows.map(fromRow);
  }

  async listClosed(limit: number): Promise<readonly InboxMessage[]> {
    const rows = await this.db
      .selectFrom('inbox_messages')
      .selectAll()
      .where('closed_at', 'is not', null)
      .orderBy('closed_at', 'desc')
      .orderBy('id', 'asc')
      .limit(limit)
      .execute();
    return rows.map(fromRow);
  }
}
