import { sql, type Kysely, type Selectable } from 'kysely';
import {
  defaultBlogPlan,
  isLanguage,
  weekdays,
  type BlogCategory,
  type BlogKind,
  type BlogOrigin,
  type BlogPlan,
  type BlogPost,
  type BlogPostId,
  type BlogStatus,
  type BlogTranslation,
  type Language,
  type LocalDate,
  type Weekday,
} from '@thp/domain';
import type {
  BlogPlanRepository,
  BlogPostRepository,
  PublishedPostQuery,
  StoredBlogPlan,
} from '@thp/ports';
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
      kind: row.kind as BlogKind,
      category: row.category as BlogCategory,
      coverKey: row.cover_key,
      imageCredit: row.image_credit,
      author: row.author,
      createdAt: row.created_at,
      origin: row.origin as BlogOrigin,
      scheduledFor: row.scheduled_for,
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
          kind: post.kind,
          category: post.category,
          cover_key: post.coverKey,
          image_credit: post.imageCredit,
          author: post.author,
          created_at: post.createdAt,
          origin: post.origin,
          scheduled_for: post.scheduledFor,
        })
        .onConflict((oc) =>
          oc.column('id').doUpdateSet({
            kind: post.kind,
            category: post.category,
            cover_key: post.coverKey,
            image_credit: post.imageCredit,
            author: post.author,
            origin: post.origin,
            scheduled_for: post.scheduledFor,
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
      .where('blog_translations.status', '=', 'published')
      .where('blog_posts.kind', '=', query.kind);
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

const isWeekday = (value: string): value is Weekday =>
  (weekdays as readonly string[]).includes(value);

/** The single content plan row (id 1); the default plan until one is saved. */
export class PostgresBlogPlanRepository implements BlogPlanRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async get(): Promise<StoredBlogPlan> {
    const row = await this.db
      .selectFrom('blog_plan')
      .selectAll()
      .where('id', '=', 1)
      .executeTakeFirst();
    if (row === undefined) return { ...defaultBlogPlan, lastFilledDay: null, fillRequested: false };
    return {
      enabled: row.enabled,
      days: row.days.filter(isWeekday),
      resourceDays: row.resource_days.filter(isWeekday),
      hour: row.hour,
      language: isLanguage(row.language) ? row.language : defaultBlogPlan.language,
      translateTo: row.translate_to.filter(isLanguage),
      lastFilledDay: row.last_filled_day as LocalDate | null,
      fillRequested: row.fill_requested,
    };
  }

  async save(plan: BlogPlan): Promise<void> {
    const values = {
      enabled: plan.enabled,
      days: [...plan.days],
      resource_days: [...plan.resourceDays],
      hour: plan.hour,
      language: plan.language,
      translate_to: [...plan.translateTo],
    };
    await this.db
      .insertInto('blog_plan')
      .values({ id: 1, ...values, last_filled_day: null })
      .onConflict((oc) => oc.column('id').doUpdateSet(values))
      .execute();
  }

  async requestFill(): Promise<void> {
    await this.ensureRow();
    await this.db
      .updateTable('blog_plan')
      .set({ fill_requested: true })
      .where('id', '=', 1)
      .execute();
  }

  async claimFill(day: LocalDate): Promise<boolean> {
    await this.ensureRow();
    const claimed = await this.db
      .updateTable('blog_plan')
      .set({ last_filled_day: day, fill_requested: false })
      .where('id', '=', 1)
      .where((eb) =>
        eb.or([
          eb('fill_requested', '=', true),
          sql<boolean>`last_filled_day is distinct from ${day}`,
        ]),
      )
      .returning('id')
      .executeTakeFirst();
    return claimed !== undefined;
  }

  /** The plan row, created with the default plan when none was saved yet. */
  private async ensureRow(): Promise<void> {
    await this.db
      .insertInto('blog_plan')
      .values({
        id: 1,
        enabled: defaultBlogPlan.enabled,
        days: [...defaultBlogPlan.days],
        resource_days: [...defaultBlogPlan.resourceDays],
        hour: defaultBlogPlan.hour,
        language: defaultBlogPlan.language,
        translate_to: [...defaultBlogPlan.translateTo],
        last_filled_day: null,
      })
      .onConflict((oc) => oc.column('id').doNothing())
      .execute();
  }
}
