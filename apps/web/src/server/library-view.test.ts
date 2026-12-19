import { describe, expect, it } from 'vitest';
import { copyPath, libraryQuery, sharePath, workPath } from './library-view.ts';

describe('the library filters', () => {
  it("start in the teacher's language, newest first", () => {
    expect(libraryQuery({}, 'es')).toEqual({
      filter: { language: 'es' },
      order: 'newest',
      language: 'es',
    });
  });

  it('read every filter from the address', () => {
    expect(
      libraryQuery(
        {
          kind: 'game',
          subject: 'math',
          grade: '3',
          language: 'all',
          standard: ' 3.NF ',
          q: ['fractions', 'ignored'],
          order: 'copies',
        },
        'en',
      ),
    ).toEqual({
      filter: { kind: 'game', subject: 'math', grade: '3', standard: '3.NF', text: 'fractions' },
      order: 'copies',
      language: 'all',
    });
  });

  it('ignore values that are not on the lists', () => {
    expect(
      libraryQuery(
        { kind: 'video', subject: 'astrology', grade: '13', language: 'xx', order: 'random' },
        'fr',
      ),
    ).toEqual({ filter: { language: 'fr' }, order: 'newest', language: 'fr' });
  });

  it('keep typed words short', () => {
    const query = libraryQuery({ q: 'a'.repeat(300), standard: 'b'.repeat(80) }, 'en');
    expect(query.filter.text).toHaveLength(100);
    expect(query.filter.standard).toHaveLength(40);
  });
});

describe('library links', () => {
  it('open each kind of copy where it is edited', () => {
    expect(copyPath('es', { kind: 'plan', id: 'p1' }, null)).toBe('/es/app/plans/p1');
    expect(copyPath('en', { kind: 'game', id: 'g1' }, null)).toBe('/en/app/games/g1');
    expect(copyPath('en', { kind: 'rubric', id: 'r1' }, null)).toBe('/en/app/rubrics/r1');
    expect(copyPath('en', { kind: 'project', id: 'x1' }, 'c1')).toBe(
      '/en/app/classes/c1/projects/x1',
    );
  });

  it('lead back to where the work is edited', () => {
    expect(workPath('en', 'project', 'x1', 'c1')).toBe('/en/app/classes/c1/projects/x1');
    expect(workPath('en', 'plan', 'p1', null)).toBe('/en/app/plans/p1');
  });

  it('lead to the share form for a piece of work', () => {
    expect(sharePath('en', 'game', 'g 1')).toBe('/en/app/library/share?kind=game&id=g%201');
  });
});
