import { describe, expect, it } from 'vitest';
import {
  defaultBlogPlan,
  type BlogPost,
  type BlogPostId,
  type BlogTranslation,
  type Language,
  type LocalDate,
} from '@thp/domain';
import type { BlogPlanRepository, BlogPostRepository } from '@thp/ports';

const day = (n: number) => new Date(Date.UTC(2026, 11, n, 12));

export const aBlogTranslation = (
  overrides: Partial<BlogTranslation> & { readonly locale?: Language } = {},
): BlogTranslation => ({
  locale: 'en',
  slug: 'lesson-plans-in-spanish',
  title: 'Lesson plans in Spanish',
  description: 'How to plan a week of lessons in Spanish, aligned with the standards.',
  body: 'A useful paragraph for teachers. '.repeat(20).trim(),
  coverAlt: '',
  status: 'draft',
  publishedAt: null,
  updatedAt: day(1),
  ...overrides,
});

export const aBlogPost = (overrides: Partial<BlogPost> = {}): BlogPost => ({
  id: 'post-1' as BlogPostId,
  kind: 'article',
  category: 'lesson-planning',
  coverKey: null,
  imageCredit: '',
  author: 'Juan Torres',
  createdAt: day(1),
  origin: 'editor',
  scheduledFor: null,
  translations: [aBlogTranslation()],
  ...overrides,
});

const published = (locale: Language, slug: string, on: number): BlogTranslation =>
  aBlogTranslation({ locale, slug, status: 'published', publishedAt: day(on), updatedAt: day(on) });

export function blogPostRepositoryContract(
  name: string,
  make: () => Promise<BlogPostRepository>,
): void {
  describe(`${name} (BlogPostRepository contract)`, () => {
    it('keeps a post with every language version, and replaces them on save', async () => {
      const posts = await make();
      const post = aBlogPost({
        coverKey: 'blog/post-1',
        translations: [aBlogTranslation(), aBlogTranslation({ locale: 'es', slug: 'planes' })],
      });
      await posts.save(post);
      expect(await posts.findById(post.id)).toEqual(post);
      const english = { ...post, translations: [aBlogTranslation({ title: 'New title' })] };
      await posts.save(english);
      expect(await posts.findById(post.id)).toEqual(english);
    });

    it('keeps whether a post is a free resource, and its cover photo’s credit', async () => {
      const posts = await make();
      const post = aBlogPost({
        kind: 'resource',
        coverKey: 'blog/post-1',
        imageCredit: 'Image by Ana from [Pixabay](https://pixabay.com)',
      });
      await posts.save(post);
      expect(await posts.findById(post.id)).toEqual(post);
      await posts.save({ ...post, imageCredit: '' });
      expect((await posts.findById(post.id))?.imageCredit).toBe('');
    });

    it('keeps who started a post and when it is scheduled to go out', async () => {
      const posts = await make();
      const post = aBlogPost({
        origin: 'assistant',
        scheduledFor: new Date('2026-12-08T11:00:00Z'),
      });
      await posts.save(post);
      expect(await posts.findById(post.id)).toEqual(post);
      await posts.save({ ...post, scheduledFor: null });
      expect((await posts.findById(post.id))?.scheduledFor).toBeNull();
    });

    it('finds a published version by its language and address, never a draft', async () => {
      const posts = await make();
      await posts.save(
        aBlogPost({
          translations: [
            published('en', 'one', 2),
            aBlogTranslation({ locale: 'es', slug: 'uno' }),
          ],
        }),
      );
      expect((await posts.findPublished('en', 'one'))?.id).toBe('post-1');
      expect(await posts.findPublished('es', 'uno')).toBeNull();
      expect(await posts.findPublished('fr', 'one')).toBeNull();
    });

    it('lists published posts in a language, newest first, by category and up to a limit', async () => {
      const posts = await make();
      await posts.save(
        aBlogPost({ id: 'old' as BlogPostId, translations: [published('en', 'old', 2)] }),
      );
      await posts.save(
        aBlogPost({
          id: 'new' as BlogPostId,
          category: 'grading',
          translations: [published('en', 'new', 5)],
        }),
      );
      await posts.save(
        aBlogPost({ id: 'draft' as BlogPostId, translations: [aBlogTranslation({ slug: 'd' })] }),
      );
      const ids = async (query: Parameters<BlogPostRepository['listPublished']>[0]) =>
        (await posts.listPublished(query)).map((p) => p.id);
      await posts.save(
        aBlogPost({
          id: 'checklist' as BlogPostId,
          kind: 'resource',
          translations: [published('en', 'checklist', 6)],
        }),
      );
      expect(await ids({ locale: 'en', kind: 'article', limit: 10 })).toEqual(['new', 'old']);
      expect(await ids({ locale: 'en', kind: 'article', category: 'grading', limit: 10 })).toEqual([
        'new',
      ]);
      expect(await ids({ locale: 'en', kind: 'article', limit: 1 })).toEqual(['new']);
      expect(await ids({ locale: 'es', kind: 'article', limit: 10 })).toEqual([]);
      expect(await ids({ locale: 'en', kind: 'resource', limit: 10 })).toEqual(['checklist']);
    });

    it('lists every post for the editors, drafts included, newest first', async () => {
      const posts = await make();
      await posts.save(aBlogPost({ id: 'a' as BlogPostId, createdAt: day(1) }));
      await posts.save(
        aBlogPost({
          id: 'b' as BlogPostId,
          createdAt: day(3),
          translations: [aBlogTranslation({ slug: 'b' })],
        }),
      );
      expect((await posts.listAll()).map((p) => p.id)).toEqual(['b', 'a']);
    });

    it('knows when another post already uses an address in a language', async () => {
      const posts = await make();
      await posts.save(aBlogPost());
      expect(await posts.slugInUse('en', 'lesson-plans-in-spanish', null)).toBe(true);
      expect(await posts.slugInUse('en', 'lesson-plans-in-spanish', 'post-1' as BlogPostId)).toBe(
        false,
      );
      expect(await posts.slugInUse('es', 'lesson-plans-in-spanish', null)).toBe(false);
    });

    it('deletes a post with its language versions', async () => {
      const posts = await make();
      await posts.save(aBlogPost());
      await posts.delete('post-1' as BlogPostId);
      expect(await posts.findById('post-1' as BlogPostId)).toBeNull();
      expect(await posts.slugInUse('en', 'lesson-plans-in-spanish', null)).toBe(false);
    });
  });
}

export function blogPlanRepositoryContract(
  name: string,
  make: () => Promise<BlogPlanRepository>,
): void {
  describe(`${name} (BlogPlanRepository contract)`, () => {
    const today = '2026-12-03' as LocalDate;

    it('is the default plan, never filled, until one is saved', async () => {
      const plans = await make();
      expect(await plans.get()).toEqual({
        ...defaultBlogPlan,
        lastFilledDay: null,
        fillRequested: false,
      });
    });

    it('keeps the saved plan, and keeps the day it was filled when the plan changes', async () => {
      const plans = await make();
      const plan = {
        enabled: true,
        days: ['Mon', 'Wed'] as const,
        resourceDays: ['Tue', 'Thu'] as const,
        hour: 9,
        language: 'es' as const,
        translateTo: ['en', 'fr'] as const,
      };
      await plans.save(plan);
      expect(await plans.claimFill(today)).toBe(true);
      await plans.save({ ...plan, hour: 10 });
      expect(await plans.get()).toEqual({
        ...plan,
        hour: 10,
        lastFilledDay: today,
        fillRequested: false,
      });
    });

    it('lets the week be filled once a day, and again when asked', async () => {
      const plans = await make();
      expect(await plans.claimFill(today)).toBe(true);
      expect(await plans.claimFill(today)).toBe(false);
      await plans.requestFill();
      expect((await plans.get()).fillRequested).toBe(true);
      expect(await plans.claimFill(today)).toBe(true);
      expect(await plans.claimFill(today)).toBe(false);
      expect(await plans.claimFill('2026-12-04' as LocalDate)).toBe(true);
    });
  });
}
