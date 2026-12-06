import { sql, type Kysely, type Selectable } from 'kysely';
import {
  socialChannels,
  socialLocales,
  socialPostStatuses,
  type BlogPostId,
  type LocalDate,
  type SocialChannel,
  type SocialLocale,
  type SocialPost,
  type SocialPostStatus,
} from '@thp/domain';
import type { SocialPostRepository } from '@thp/ports';
import { oneOf } from '../mappers/columns.ts';
import type { Database, SocialPostsTable } from '../schema.ts';

const fromRow = (row: Selectable<SocialPostsTable>): SocialPost => ({
  id: row.id,
  week: row.week as LocalDate,
  channel: oneOf<SocialChannel>(socialChannels, row.channel, 'social_posts.channel'),
  locale: oneOf<SocialLocale>(socialLocales, row.locale, 'social_posts.locale'),
  postId: row.post_id as BlogPostId,
  path: row.path,
  text: row.text,
  status: oneOf<SocialPostStatus>(socialPostStatuses, row.status, 'social_posts.status'),
  createdAt: row.created_at,
  decidedAt: row.decided_at,
});

export class PostgresSocialPostRepository implements SocialPostRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async saveAll(posts: readonly SocialPost[]): Promise<void> {
    if (posts.length === 0) return;
    await this.db
      .insertInto('social_posts')
      .values(
        posts.map((post) => ({
          id: post.id,
          week: post.week,
          channel: post.channel,
          locale: post.locale,
          post_id: post.postId,
          path: post.path,
          text: post.text,
          status: post.status,
          created_at: post.createdAt,
          decided_at: post.decidedAt,
        })),
      )
      .onConflict((conflict) =>
        conflict.column('id').doUpdateSet((eb) => ({
          status: eb.ref('excluded.status'),
          decided_at: eb.ref('excluded.decided_at'),
        })),
      )
      .execute();
  }

  async findById(id: string): Promise<SocialPost | null> {
    const row = await this.db
      .selectFrom('social_posts')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : fromRow(row);
  }

  async listRecent(limit: number): Promise<readonly SocialPost[]> {
    const rows = await this.db
      .selectFrom('social_posts')
      .selectAll()
      .orderBy('week', 'desc')
      .orderBy(sql`case channel when 'linkedin' then 0 else 1 end`)
      .orderBy('locale', 'asc')
      .orderBy('id', 'asc')
      .limit(limit)
      .execute();
    return rows.map(fromRow);
  }

  async sharedPostIds(): Promise<readonly BlogPostId[]> {
    const rows = await this.db.selectFrom('social_posts').select('post_id').distinct().execute();
    return rows.map((row) => row.post_id as BlogPostId);
  }

  async lastRunWeek(): Promise<LocalDate | null> {
    const row = await this.db
      .selectFrom('social_post_runs')
      .select('last_week')
      .where('id', '=', 1)
      .executeTakeFirst();
    return row === undefined ? null : (row.last_week as LocalDate);
  }

  async markRun(week: LocalDate): Promise<void> {
    await this.db
      .insertInto('social_post_runs')
      .values({ id: 1, last_week: week })
      .onConflict((conflict) => conflict.column('id').doUpdateSet({ last_week: week }))
      .execute();
  }
}
