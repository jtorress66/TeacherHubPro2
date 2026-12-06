import type { BlogPostId, LocalDate, SocialPost } from '@thp/domain';
import type { SocialPostRepository } from '@thp/ports';

const channelOrder = { linkedin: 0, youtube: 1 } as const;

export class InMemorySocialPostRepository implements SocialPostRepository {
  private readonly posts = new Map<string, SocialPost>();
  private lastWeek: LocalDate | null = null;

  saveAll(posts: readonly SocialPost[]) {
    for (const post of posts) this.posts.set(post.id, post);
    return Promise.resolve();
  }

  findById(id: string) {
    return Promise.resolve(this.posts.get(id) ?? null);
  }

  listRecent(limit: number) {
    return Promise.resolve(
      [...this.posts.values()]
        .sort(
          (a, b) =>
            b.week.localeCompare(a.week) ||
            channelOrder[a.channel] - channelOrder[b.channel] ||
            a.locale.localeCompare(b.locale) ||
            a.id.localeCompare(b.id),
        )
        .slice(0, limit),
    );
  }

  sharedPostIds() {
    return Promise.resolve([...new Set([...this.posts.values()].map((p) => p.postId))]);
  }

  lastRunWeek() {
    return Promise.resolve(this.lastWeek);
  }

  markRun(week: LocalDate) {
    this.lastWeek = week;
    return Promise.resolve();
  }
}

export const aSocialPost = (overrides: Partial<SocialPost> = {}): SocialPost => ({
  id: 'social-1',
  week: '2026-12-07' as LocalDate,
  channel: 'linkedin',
  locale: 'en',
  postId: 'post-1' as BlogPostId,
  path: '/en/blog/plan-a-week',
  text: 'Planning a whole week of lessons can start with one clear goal. Our new article shows how to plan each day around it, with a checklist you can print and use on Monday.',
  status: 'pending',
  createdAt: new Date('2026-12-07T12:00:00Z'),
  decidedAt: null,
  ...overrides,
});
