import type { Kysely } from 'kysely';

/**
 * How a lead first found the website: the channel (Google, LinkedIn, a tagged link…), the other
 * site's address or the campaign source, the campaign name, and the first page they opened.
 * Empty for leads from before, and when the visitor's browser kept nothing.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('leads')
    .addColumn('arrival_channel', 'text')
    .addColumn('arrival_site', 'text')
    .addColumn('arrival_campaign', 'text')
    .addColumn('arrival_landing', 'text')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('leads')
    .dropColumn('arrival_channel')
    .dropColumn('arrival_site')
    .dropColumn('arrival_campaign')
    .dropColumn('arrival_landing')
    .execute();
}
