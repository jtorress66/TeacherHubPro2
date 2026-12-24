import { describe, expect, it } from 'vitest';
import { renderTxCatalog } from './import-tx-standards.ts';
import { categoryOf } from './tx-standards/categories.ts';
import { chapters } from './tx-standards/chapters.ts';

const oral =
  'Developing and sustaining foundational language skills: listening, speaking, discussion, and thinking--oral language';

describe('renderTxCatalog', () => {
  it('writes the catalog as a typed module that names its source, with plan categories', () => {
    const source = renderTxCatalog([
      {
        code: 'TEKS.ELAR.3.1.A',
        subject: 'ela',
        place: '3',
        strand: oral,
        description: 'listen actively',
      },
    ]);
    expect(source).toContain('19 Texas Administrative Code, chapters 110 to 113');
    expect(source).toContain(
      '  ["TEKS.ELAR.3.1.A","ela","3","listening_speaking","listen actively"],',
    );
  });

  it('stops at an English strand it does not know, instead of guessing its category', () => {
    expect(categoryOf('math', 'Number and operations')).toBe('other');
    expect(() => categoryOf('ela', 'Penmanship')).toThrow('Penmanship');
  });

  it('reads one section for every grade and course, each once', () => {
    const sections = chapters.flatMap((chapter) => chapter.sections);
    expect(sections.every(({ section }) => /^11[0-3]\.\d+$/u.test(section))).toBe(true);
    expect(new Set(sections.map(({ section }) => section)).size).toBe(sections.length);
  });
});
