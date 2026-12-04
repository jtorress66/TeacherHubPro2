import { describe, expect, it } from 'vitest';
import {
  aiEstimateForAutoPost,
  blogPostsAhead,
  defaultBlogPlan,
  isWaitingForReview,
  nextPublishSlot,
  postsToDraft,
  validateBlogPlan,
  type BlogPlan,
  type BlogPost,
  type BlogPostId,
} from '../index.ts';

const plan: BlogPlan = { ...defaultBlogPlan, enabled: true };

const post = (over: Partial<BlogPost> = {}): BlogPost => ({
  id: 'p1' as BlogPostId,
  category: 'grading',
  coverKey: null,
  author: 'TeacherHubPro',
  createdAt: new Date('2026-12-01T12:00:00Z'),
  origin: 'assistant',
  scheduledFor: null,
  translations: [
    {
      locale: 'en',
      slug: 'a',
      title: 'A',
      description: '',
      body: '',
      coverAlt: '',
      status: 'draft',
      publishedAt: null,
      updatedAt: new Date('2026-12-01T12:00:00Z'),
    },
  ],
  ...over,
});

describe('the blog’s content plan', () => {
  it('starts off, publishing Monday, Tuesday, Thursday and Friday at 7:00 in English and Spanish', () => {
    expect(defaultBlogPlan).toEqual({
      enabled: false,
      days: ['Mon', 'Tue', 'Thu', 'Fri'],
      hour: 7,
      language: 'en',
      translateTo: ['es'],
    });
  });

  it('accepts days, an hour and languages as sent from a form, tidied', () => {
    expect(
      validateBlogPlan({
        enabled: true,
        days: ['Fri', 'Mon'],
        hour: '9',
        language: 'es',
        translateTo: ['en', 'es', 'fr'],
      }),
    ).toEqual({
      ok: true,
      value: { enabled: true, days: ['Mon', 'Fri'], hour: 9, language: 'es', translateTo: ['en', 'fr'] },
    });
  });

  it('needs at least one publishing day, a real hour and real languages', () => {
    const base = { enabled: true, days: ['Mon'], hour: '7', language: 'en', translateTo: [] };
    expect(validateBlogPlan({ ...base, days: [] })).toMatchObject({
      ok: false,
      error: { field: 'days' },
    });
    expect(validateBlogPlan({ ...base, days: ['Someday'] })).toMatchObject({ ok: false });
    expect(validateBlogPlan({ ...base, hour: '24' })).toMatchObject({
      ok: false,
      error: { field: 'hour' },
    });
    expect(validateBlogPlan({ ...base, language: 'xx' })).toMatchObject({
      ok: false,
      error: { field: 'language' },
    });
    expect(validateBlogPlan({ ...base, translateTo: ['ru'] })).toMatchObject({
      ok: false,
      error: { field: 'translateTo' },
    });
  });
});

describe('publishing slots (Puerto Rico time, which has no daylight saving)', () => {
  // Wednesday 2026-12-02, 10:00 in Puerto Rico (14:00 UTC).
  const wednesday = new Date('2026-12-02T14:00:00Z');

  it('is the next publishing day at the plan’s hour', () => {
    expect(nextPublishSlot(plan, wednesday, [])).toEqual(new Date('2026-12-03T11:00:00Z'));
  });

  it('is today when today’s hour has not come yet', () => {
    const thursdayDawn = new Date('2026-12-03T09:00:00Z');
    expect(nextPublishSlot(plan, thursdayDawn, [])).toEqual(new Date('2026-12-03T11:00:00Z'));
  });

  it('skips slots other posts already have', () => {
    const taken = [new Date('2026-12-03T11:00:00Z'), new Date('2026-12-04T11:00:00Z')];
    expect(nextPublishSlot(plan, wednesday, taken)).toEqual(new Date('2026-12-07T11:00:00Z'));
  });
});

describe('keeping a week of posts ahead', () => {
  const now = new Date('2026-12-02T14:00:00Z');

  it('counts the assistant’s drafts waiting for review and the posts scheduled to come', () => {
    const posts = [
      post(),
      post({ scheduledFor: new Date('2026-12-03T11:00:00Z') }),
      post({ origin: 'editor' }),
    ];
    expect(posts.filter(isWaitingForReview)).toHaveLength(1);
    expect(blogPostsAhead(posts, now)).toBe(2);
  });

  it('does not count a published post or the editor’s own drafts as waiting', () => {
    const published = post({
      translations: post().translations.map((t) => ({ ...t, status: 'published' as const })),
    });
    expect(isWaitingForReview(published)).toBe(false);
    expect(isWaitingForReview(post({ origin: 'editor' }))).toBe(false);
  });

  it('drafts only what is missing for one week, and nothing while the plan is off', () => {
    expect(postsToDraft(plan, 0)).toBe(4);
    expect(postsToDraft(plan, 3)).toBe(1);
    expect(postsToDraft(plan, 6)).toBe(0);
    expect(postsToDraft({ ...plan, enabled: false }, 0)).toBe(0);
  });

  it('estimates an automatic post: topics, a draft and each translation', () => {
    expect(aiEstimateForAutoPost(plan)).toBe(30_000 + 150_000 + 100_000);
    expect(aiEstimateForAutoPost({ ...plan, translateTo: [] })).toBe(180_000);
  });
});
