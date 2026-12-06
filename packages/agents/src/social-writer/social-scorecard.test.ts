import { describe, expect, it } from 'vitest';
import type { BlogPostId, SocialSource } from '@thp/domain';
import type { SocialDraft } from '@thp/ports';
import { scoreSocialPosts } from './social-scorecard.ts';

const source: SocialSource = {
  postId: 'p1' as BlogPostId,
  locale: 'en',
  path: '/en/blog/plan-a-week',
  title: 'Plan a week of lessons around one goal',
  description: 'A practical way to plan a full week of lessons in one sitting.',
  excerpt: 'Pick one goal for the week, then plan each day around it in 5 steps.',
};

const linkedin: SocialDraft = {
  postId: source.postId,
  locale: 'en',
  channel: 'linkedin',
  text: 'Planning a whole week of lessons gets easier when everything starts from one clear goal. Our new article walks through it in 5 steps, from choosing the goal to planning each day around it. #teachers',
};
const youtube: SocialDraft = {
  ...linkedin,
  channel: 'youtube',
  text: 'New on the blog: plan a full week of lessons around one clear goal, in 5 simple steps for Monday.',
};

describe('scoreSocialPosts', () => {
  it('scores full marks for both posts, fitting, in the right language, stating only the post', () => {
    expect(scoreSocialPosts([source], [linkedin, youtube])).toEqual({
      structure: 1,
      count: 1,
      fits: 1,
      language: 1,
      grounded: 1,
    });
  });

  it('marks down a missing post, nothing at all, and an invented number', () => {
    expect(scoreSocialPosts([source], [linkedin]).count).toBe(0.5);
    expect(scoreSocialPosts([source], null).structure).toBe(0);
    const invented = { ...youtube, text: `${youtube.text} 92% of teachers agree.` };
    expect(scoreSocialPosts([source], [linkedin, invented]).grounded).toBe(0.5);
  });
});
