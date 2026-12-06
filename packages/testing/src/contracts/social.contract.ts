import { describe, expect, it } from 'vitest';
import type { BlogPostId, LocalDate } from '@thp/domain';
import type { SocialPostRepository } from '@thp/ports';
import { aSocialPost } from '../fakes/social.ts';

const week = (value: string) => value as LocalDate;

export function socialPostRepositoryContract(
  name: string,
  make: () => Promise<SocialPostRepository>,
): void {
  describe(`${name} (SocialPostRepository contract)`, () => {
    it('keeps drafts, finds one, and lists the newest week first, LinkedIn before YouTube', async () => {
      const posts = await make();
      const older = aSocialPost({ id: 's-old', week: week('2026-11-30') });
      const youtube = aSocialPost({ id: 's-yt', channel: 'youtube', text: 'Short post text.' });
      const spanish = aSocialPost({ id: 's-es', locale: 'es', path: '/es/blog/planificar' });
      const english = aSocialPost({ id: 's-en' });
      await posts.saveAll([older, youtube, spanish, english]);
      expect(await posts.findById('s-es')).toEqual(spanish);
      expect(await posts.findById('nope')).toBeNull();
      expect((await posts.listRecent(10)).map((p) => p.id)).toEqual([
        's-en',
        's-es',
        's-yt',
        's-old',
      ]);
      expect((await posts.listRecent(1)).map((p) => p.id)).toEqual(['s-en']);
    });

    it('updates a draft’s status when saved again', async () => {
      const posts = await make();
      await posts.saveAll([aSocialPost()]);
      const posted = aSocialPost({ status: 'posted', decidedAt: new Date('2026-12-08T10:00:00Z') });
      await posts.saveAll([posted]);
      expect(await posts.findById('social-1')).toEqual(posted);
    });

    it('knows which blog posts were shared and the week of the last run', async () => {
      const posts = await make();
      expect(await posts.sharedPostIds()).toEqual([]);
      expect(await posts.lastRunWeek()).toBeNull();
      await posts.saveAll([
        aSocialPost({ id: 'a', postId: 'p1' as BlogPostId }),
        aSocialPost({ id: 'b', postId: 'p1' as BlogPostId, locale: 'es' }),
        aSocialPost({ id: 'c', postId: 'p2' as BlogPostId }),
      ]);
      expect([...(await posts.sharedPostIds())].sort()).toEqual(['p1', 'p2']);
      await posts.markRun(week('2026-11-30'));
      await posts.markRun(week('2026-12-07'));
      expect(await posts.lastRunWeek()).toBe('2026-12-07');
    });
  });
}
