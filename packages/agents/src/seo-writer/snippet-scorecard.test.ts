import { describe, expect, it } from 'vitest';
import type { BlogPostId, SnippetCandidate } from '@thp/domain';
import type { SnippetDraft } from '@thp/ports';
import { snippetInventedNumbers, scoreSnippets } from './snippet-scorecard.ts';

const candidate = (overrides: Partial<SnippetCandidate> = {}): SnippetCandidate => ({
  postId: 'p1' as BlogPostId,
  locale: 'en',
  path: '/en/blog/plan-a-week',
  title: 'Planning',
  description: 'How to plan.',
  excerpt: 'Pick one goal for the week, then plan each day around it in 5 steps.',
  reasons: ['title_short'],
  search: null,
  ...overrides,
});

const draft = (overrides: Partial<SnippetDraft> = {}): SnippetDraft => ({
  postId: 'p1' as BlogPostId,
  locale: 'en',
  title: 'How to plan a week of lessons around one clear goal',
  description:
    'Pick one goal for the week and plan each day around it in 5 simple steps you can use on Monday.',
  why: 'Names what teachers search for.',
  ...overrides,
});

describe('scoreSnippets', () => {
  it('scores full marks for a fitting fix in the right language that states only the post', () => {
    expect(scoreSnippets([candidate()], [draft()])).toEqual({
      structure: 1,
      count: 1,
      fits: 1,
      language: 1,
      grounded: 1,
    });
  });

  it('scores zero when nothing usable came back', () => {
    expect(scoreSnippets([candidate()], null)).toEqual({
      structure: 0,
      count: 0,
      fits: 0,
      language: 0,
      grounded: 0,
    });
  });

  it('counts the posts left without a fix', () => {
    const second = candidate({ postId: 'p2' as BlogPostId });
    expect(scoreSnippets([candidate(), second], [draft()]).count).toBe(0.5);
  });

  it('marks down a title too short, the wrong language and an invented number', () => {
    const scores = scoreSnippets(
      [candidate()],
      [
        draft({
          title: 'Planning',
          description:
            'Elija una meta para la semana y planifique cada día de clases con una rutina sencilla para el lunes.',
        }),
      ],
    );
    expect(scores).toMatchObject({ fits: 0, language: 0 });
    const invented = draft({
      description:
        '92% of teachers save time when they pick one goal for the week and plan each day around it.',
    });
    expect(scoreSnippets([candidate()], [invented]).grounded).toBe(0);
  });

  it('counts a number the post spells out in words as stated by the post', () => {
    const rubricas = candidate({
      locale: 'es',
      title: 'Rúbricas',
      excerpt: 'Use cuatro niveles y compártala el primer día del proyecto.',
    });
    const fourLevels = draft({
      locale: 'es',
      title: 'Cómo hacer una rúbrica clara con 4 niveles',
      description:
        'Cree una rúbrica con 4 niveles y verbos observables, y compártala el primer día del proyecto.',
    });
    expect(scoreSnippets([rubricas], [fourLevels]).grounded).toBe(1);
    expect(
      scoreSnippets([rubricas], [{ ...fourLevels, title: 'Cómo hacer una rúbrica con 5 niveles' }])
        .grounded,
    ).toBe(0);
  });

  it('names what a fix invented, for the report', () => {
    const invented = draft({ title: 'How 92% of teachers plan a week of lessons' });
    expect(snippetInventedNumbers(candidate(), invented)).toEqual(['92']);
    expect(snippetInventedNumbers(candidate(), draft())).toEqual([]);
  });

  it('judges a Chinese fix by its Chinese lengths', () => {
    const zh = candidate({
      locale: 'zh',
      title: '计划',
      excerpt: '为一周选一个目标，然后围绕它安排每一天。',
    });
    const scores = scoreSnippets(
      [zh],
      [
        draft({
          locale: 'zh',
          title: '如何围绕一个明确目标规划一周的课程',
          description: '为一周选一个清晰的目标，再围绕它安排每天的课程，周一就能用上的简单方法。',
        }),
      ],
    );
    expect(scores).toEqual({ structure: 1, count: 1, fits: 1, language: 1, grounded: 1 });
  });
});
