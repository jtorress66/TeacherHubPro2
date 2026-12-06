import { describe, expect, it } from 'vitest';
import type { BlogPost, BlogTranslation } from '../blog/blog.ts';
import type { BlogPostId } from '../shared/ids.ts';
import {
  checkSnippet,
  maxSnippetCandidates,
  pickSnippetCandidates,
  postExcerpt,
} from './snippet-fixes.ts';

const at = new Date('2026-12-01T12:00:00Z');
const site = 'https://teacherhubpro.com';

const version = (overrides: Partial<BlogTranslation> = {}): BlogTranslation => ({
  locale: 'en',
  slug: 'plan-a-week',
  title: 'How to plan a whole week of lessons in one hour',
  description:
    'A practical way to plan a full week of lessons in one sitting, with a checklist you can print.',
  body: '## Start with the goal\n\nPick **one** goal for the week. See [the planner](/en/features).',
  coverAlt: '',
  status: 'published',
  publishedAt: at,
  updatedAt: at,
  ...overrides,
});

const post = (
  id: string,
  translations: readonly BlogTranslation[],
  kind: BlogPost['kind'] = 'article',
): BlogPost => ({
  id: id as BlogPostId,
  kind,
  category: 'lesson-planning',
  origin: 'editor',
  scheduledFor: null,
  coverKey: null,
  imageCredit: '',
  author: 'Juan',
  createdAt: at,
  translations,
});

const pick = (input: Partial<Parameters<typeof pickSnippetCandidates>[0]>) =>
  pickSnippetCandidates({ posts: [], auditIssues: [], googlePages: [], holds: [], ...input });

describe('pickSnippetCandidates', () => {
  it('picks a published version the audit flagged, with its reasons, text and path', () => {
    const picked = pick({
      posts: [post('p1', [version(), version({ locale: 'es', slug: 'planificar' })])],
      auditIssues: [
        { issue: 'long_title', urls: [`${site}/es/blog/planificar`] },
        { issue: 'short_description', urls: [`${site}/es/blog/planificar/`] },
        { issue: 'thin_content', urls: [`${site}/en/blog/plan-a-week`] },
      ],
    });
    expect(picked).toEqual([
      {
        postId: 'p1',
        locale: 'es',
        path: '/es/blog/planificar',
        title: version().title,
        description: version().description,
        excerpt: 'Start with the goal Pick one goal for the week. See the planner.',
        reasons: ['title_long', 'description_short'],
        search: null,
      },
    ]);
  });

  it('picks a page Google shows often but few click, on the first two pages of results', () => {
    const row = (key: string, impressions: number, clicks: number, position: number | null) => ({
      key,
      impressions,
      clicks,
      position,
    });
    const posts = [
      post('seen', [version({ slug: 'seen' })]),
      post('clicked', [version({ slug: 'clicked' })]),
      post('rare', [version({ slug: 'rare' })]),
      post('deep', [version({ slug: 'deep' })]),
      post('kit', [version({ slug: 'kit' })], 'resource'),
    ];
    const picked = pick({
      posts,
      googlePages: [
        row(`${site}/en/blog/seen`, 400, 2, 8.5),
        row(`${site}/en/blog/clicked`, 400, 40, 3),
        row(`${site}/en/blog/rare`, 30, 0, 5),
        row(`${site}/en/blog/deep`, 900, 1, 35),
        row(`${site}/en/resources/kit`, 120, 1, 12),
      ],
    });
    expect(picked.map((c) => [c.postId, c.reasons])).toEqual([
      ['seen', ['low_clicks']],
      ['kit', ['low_clicks']],
    ]);
    expect(picked[0]?.search).toEqual({ impressions: 400, clicks: 2, position: 8.5 });
  });

  it('puts the audit’s finds first and keeps at most 10', () => {
    const posts = Array.from({ length: 12 }, (_, i) =>
      post(`p${String(i)}`, [version({ slug: `s${String(i)}` })]),
    );
    const picked = pick({
      posts,
      auditIssues: [{ issue: 'short_title', urls: [`${site}/en/blog/s11`] }],
      googlePages: posts.map((_, i) => ({
        key: `${site}/en/blog/s${String(i)}`,
        impressions: 100 + i,
        clicks: 0,
        position: 4,
      })),
    });
    expect(picked).toHaveLength(maxSnippetCandidates);
    expect(picked[0]?.postId).toBe('p11');
    expect(picked[1]?.postId).toBe('p10');
  });

  it('leaves out drafts and versions waiting for a decision or decided lately', () => {
    const picked = pick({
      posts: [
        post('draft', [version({ slug: 'draft', status: 'draft' })]),
        post('held', [version({ slug: 'held' })]),
      ],
      auditIssues: [
        { issue: 'long_title', urls: [`${site}/en/blog/draft`, `${site}/en/blog/held`] },
      ],
      holds: [{ postId: 'held' as BlogPostId, locale: 'en' }],
    });
    expect(picked).toEqual([]);
  });
});

describe('postExcerpt', () => {
  it('keeps about the first 150 words as plain text', () => {
    const long = Array.from({ length: 200 }, (_, i) => `word${String(i)}`).join(' ');
    const excerpt = postExcerpt(long);
    expect(excerpt.split(' ')).toHaveLength(150);
    expect(excerpt.endsWith('word149…')).toBe(true);
  });
});

describe('checkSnippet', () => {
  it('accepts a title and description that fit search results, trimmed', () => {
    expect(
      checkSnippet(
        {
          title: '  Plan a week of lessons in one hour (free checklist) ',
          description:
            'A step-by-step way to plan a full week of lessons in one sitting, with a printable checklist.',
        },
        'en',
      ),
    ).toEqual({
      ok: true,
      value: {
        title: 'Plan a week of lessons in one hour (free checklist)',
        description:
          'A step-by-step way to plan a full week of lessons in one sitting, with a printable checklist.',
      },
    });
  });

  it('refuses a title or description too short or too long, with how to fix it', () => {
    const description = 'd'.repeat(100);
    expect(checkSnippet({ title: 'Too short', description }, 'en')).toEqual({
      ok: false,
      error: 'Keep the title between 30 and 60 characters.',
    });
    expect(checkSnippet({ title: 't'.repeat(61), description }, 'en').ok).toBe(false);
    expect(checkSnippet({ title: 't'.repeat(40), description: 'd'.repeat(161) }, 'en')).toEqual({
      ok: false,
      error: 'Keep the description between 70 and 160 characters.',
    });
  });

  it('uses about half the lengths for Chinese', () => {
    expect(
      checkSnippet(
        {
          title: '一周备课只需一小时的实用方法与清单',
          description:
            '用一个小时完成整整一周的备课，附可打印的清单和每天的步骤，帮助老师节省时间。',
        },
        'zh',
      ).ok,
    ).toBe(true);
    expect(checkSnippet({ title: '一'.repeat(40), description: '二'.repeat(50) }, 'zh')).toEqual({
      ok: false,
      error: 'Keep the title between 15 and 30 characters.',
    });
  });
});
