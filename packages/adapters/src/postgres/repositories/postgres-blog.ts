import type { Kysely, Selectable } from 'kysely';
import type {
  BlogCategory,
  BlogPost,
  BlogPostId,
  BlogStatus,
  BlogTranslation,
  Language,
} from '@thp/domain';
import type { BlogPostRepository, PublishedPostQuery } from '@thp/ports';
import type { BlogPostsTable, BlogTranslationsTable, Database } from '../schema.ts';

const toTranslation = (row: Selectable<BlogTranslationsTable>): BlogTranslation => ({
  locale: row.locale as Language,
  slug: row.slug,
  title: row.title,
  description: row.description,
  body: row.body,
  coverAlt: row.cover_alt,
  status: row.status as BlogStatus,
  publishedAt: row.published_at,
  updatedAt: row.updated_at,
});

/** Language versions in a fixed order, so a post reads back the same every time. */
const byLocale = (a: BlogTranslation, b: BlogTranslation) => a.locale.localeCompare(b.locale);

export class PostgresBlogPostRepository implements BlogPostRepository {
  constructor(private readonly db: Kysely<Database>) {}

  /** The posts with their language versions, in the order of the rows given. */
  private async withTranslations(rows: readonly Selectable<BlogPostsTable>[]): Promise<BlogPost[]> {
    if (rows.length === 0) return [];
    const translations = await this.db
      .selectFrom('blog_translations')
      .selectAll()
      .where(
        'post_id',
        'in',
        rows.map((row) => row.id),
      )
      .execute();
    return rows.map((row) => ({
      id: row.id as BlogPostId,
      category: row.category as BlogCategory,
      coverKey: row.cover_key,
      author: row.author,
      createdAt: row.created_at,
      translations: translations
        .filter((t) => t.post_id === row.id)
        .map(toTranslation)
        .sort(byLocale),
    }));
  }

  async save(post: BlogPost): Promise<void> {
    await this.db.transaction().execute(async (trx) => {
      await trx
        .insertInto('blog_posts')
        .values({
          id: post.id,
          category: post.category,
          cover_key: post.coverKey,
          author: post.author,
          created_at: post.createdAt,
        })
        .onConflict((oc) =>
          oc.column('id').doUpdateSet({
            category: post.category,
            cover_key: post.coverKey,
            author: post.author,
          }),
        )
        .execute();
      await trx.deleteFrom('blog_translations').where('post_id', '=', post.id).execute();
      if (post.translations.length === 0) return;
      await trx
        .insertInto('blog_translations')
        .values(
          post.translations.map((t) => ({
            post_id: post.id,
            locale: t.locale,
            slug: t.slug,
            title: t.title,
            description: t.description,
            body: t.body,
            cover_alt: t.coverAlt,
            status: t.status,
            published_at: t.publishedAt,
            updated_at: t.updatedAt,
          })),
        )
        .execute();
    });
  }

  async findById(id: BlogPostId): Promise<BlogPost | null> {
    const rows = await this.db.selectFrom('blog_posts').selectAll().where('id', '=', id).execute();
    return (await this.withTranslations(rows))[0] ?? null;
  }

  async findPublished(locale: Language, slug: string): Promise<BlogPost | null> {
    const rows = await this.db
      .selectFrom('blog_posts')
      .selectAll('blog_posts')
      .innerJoin('blog_translations', 'blog_translations.post_id', 'blog_posts.id')
      .where('blog_translations.locale', '=', locale)
      .where('blog_translations.slug', '=', slug)
      .where('blog_translations.status', '=', 'published')
      .execute();
    return (await this.withTranslations(rows))[0] ?? null;
  }

  async listPublished(query: PublishedPostQuery): Promise<readonly BlogPost[]> {
    let select = this.db
      .selectFrom('blog_posts')
      .selectAll('blog_posts')
      .innerJoin('blog_translations', 'blog_translations.post_id', 'blog_posts.id')
      .where('blog_translations.locale', '=', query.locale)
      .where('blog_translations.status', '=', 'published');
    if (query.category !== undefined) {
      select = select.where('blog_posts.category', '=', query.category);
    }
    const rows = await select
      .orderBy('blog_translations.published_at', 'desc')
      .orderBy('blog_posts.id')
      .limit(query.limit)
      .execute();
    return this.withTranslations(rows);
  }

  async listAll(): Promise<readonly BlogPost[]> {
    const rows = await this.db
      .selectFrom('blog_posts')
      .selectAll()
      .orderBy('created_at', 'desc')
      .orderBy('id')
      .execute();
    return this.withTranslations(rows);
  }

  async slugInUse(locale: Language, slug: string, except: BlogPostId | null): Promise<boolean> {
    let select = this.db
      .selectFrom('blog_translations')
      .select('post_id')
      .where('locale', '=', locale)
      .where('slug', '=', slug);
    if (except !== null) select = select.where('post_id', '!=', except);
    return (await select.executeTakeFirst()) !== undefined;
  }

  async delete(id: BlogPostId): Promise<void> {
    await this.db.deleteFrom('blog_posts').where('id', '=', id).execute();
  }
}
