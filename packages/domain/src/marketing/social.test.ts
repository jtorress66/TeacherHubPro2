import { describe, expect, it } from 'vitest';
import type { BlogPost, BlogTranslation } from '../blog/blog.ts';
import type { BlogPostId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import { checkSocialText, pickSocialSources, socialRunIsDue, socialWeekOf } from './social.ts';

const day = (value: string) => value as LocalDate;
const at = (iso: string) => new Date(iso);

const version = (overrides: Partial<BlogTranslation> = {}): BlogTranslation => ({
  locale: 'en',
  slug: 'plan-a-week',
  title: 'Plan a week of lessons around one goal',
  description: 'A practical way to plan a full week of lessons in one sitting.',
  body: 'Pick one goal for the week, then plan each day around it. '.repeat(20),
  coverAlt: '',
  status: 'published',
  publishedAt: at('2026-12-03T12:00:00Z'),
  updatedAt: at('2026-12-03T12:00:00Z'),
  ...overrides,
});

const post = (id: string, translations: readonly BlogTranslation[]): BlogPost => ({
  id: id as BlogPostId,
  kind: 'article',
  category: 'lesson-planning',
  origin: 'editor',
  scheduledFor: null,
  coverKey: null,
  imageCredit: '',
  author: 'Juan',
  createdAt: at('2026-12-01T00:00:00Z'),
  translations,
});

describe('socialWeekOf and socialRunIsDue', () => {
  it('names a week by its Monday, on Puerto Rico’s clock', () => {
    expect(socialWeekOf(at('2026-12-07T15:00:00Z'))).toBe('2026-12-07'); // Monday
    expect(socialWeekOf(at('2026-12-10T15:00:00Z'))).toBe('2026-12-07'); // Thursday
    expect(socialWeekOf(at('2026-12-07T03:00:00Z'))).toBe('2026-11-30'); // Sunday night in PR
  });

  it('is due from Monday 8:00 (Puerto Rico) until the week has had its run', () => {
    expect(socialRunIsDue(at('2026-12-07T11:59:00Z'), null)).toBe(false); // 7:59 in PR
    expect(socialRunIsDue(at('2026-12-07T12:00:00Z'), null)).toBe(true);
    expect(socialRunIsDue(at('2026-12-09T12:00:00Z'), day('2026-11-30'))).toBe(true);
    expect(socialRunIsDue(at('2026-12-09T12:00:00Z'), day('2026-12-07'))).toBe(false);
  });
});

describe('pickSocialSources', () => {
  const now = at('2026-12-07T12:00:00Z');

  it('takes the English and Spanish versions published in the last 7 days, newest first', () => {
    const posts = [
      post('p1', [
        version(),
        version({ locale: 'es', slug: 'planificar', title: 'Planificar la semana' }),
        version({ locale: 'fr', slug: 'planifier', title: 'Planifier la semaine' }),
      ]),
      post('p2', [version({ slug: 'old', publishedAt: at('2026-11-01T00:00:00Z') })]),
      post('p3', [version({ slug: 'draft', status: 'draft', publishedAt: null })]),
    ];
    const sources = pickSocialSources({ posts, now, used: [] });
    expect(sources.map((s) => `${s.postId}/${s.locale}`)).toEqual(['p1/en', 'p1/es']);
    expect(sources[0]).toMatchObject({
      title: 'Plan a week of lessons around one goal',
      path: '/en/blog/plan-a-week',
    });
    expect(sources[0]?.excerpt.length).toBeLessThanOrEqual(600);
  });

  it('falls back to the newest post not shared yet when nothing new came out', () => {
    const posts = [
      post('older', [version({ slug: 'older', publishedAt: at('2026-10-01T00:00:00Z') })]),
      post('newer', [version({ slug: 'newer', publishedAt: at('2026-11-01T00:00:00Z') })]),
    ];
    expect(pickSocialSources({ posts, now, used: [] }).map((s) => s.postId)).toEqual(['newer']);
    expect(
      pickSocialSources({ posts, now, used: ['newer' as BlogPostId] }).map((s) => s.postId),
    ).toEqual(['older']);
    expect(pickSocialSources({ posts, now, used: ['newer', 'older'] as BlogPostId[] })).toEqual([]);
  });

  it('shares at most 3 posts a week', () => {
    const posts = ['a', 'b', 'c', 'd'].map((id) => post(id, [version({ slug: id })]));
    expect(pickSocialSources({ posts, now, used: [] })).toHaveLength(3);
  });

  it('uses the resources section for a free resource', () => {
    const resource = { ...post('r', [version({ slug: 'kit' })]), kind: 'resource' as const };
    expect(pickSocialSources({ posts: [resource], now, used: [] })[0]?.path).toBe(
      '/en/resources/kit',
    );
  });
});

describe('checkSocialText', () => {
  it('keeps a LinkedIn post between 150 and 1,300 characters and a YouTube one up to 500', () => {
    expect(checkSocialText('linkedin', 'Too short.').ok).toBe(false);
    expect(checkSocialText('linkedin', 'A'.repeat(200)).ok).toBe(true);
    expect(checkSocialText('linkedin', 'A'.repeat(1400)).ok).toBe(false);
    expect(checkSocialText('youtube', 'A'.repeat(120)).ok).toBe(true);
    expect(checkSocialText('youtube', 'A'.repeat(600)).ok).toBe(false);
  });

  it('refuses links, which the app adds itself', () => {
    expect(checkSocialText('linkedin', `${'A'.repeat(200)} https://example.com`).ok).toBe(false);
    expect(checkSocialText('youtube', `${'A'.repeat(100)} www.example.com`).ok).toBe(false);
  });
});
