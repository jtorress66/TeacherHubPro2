import { describe, expect, it } from 'vitest';
import { blogCategories, brandedCoverSize, coverColors, coverTitleSize } from '../index.ts';

describe('a post’s branded cover', () => {
  it('is the size link previews use', () => {
    expect(brandedCoverSize).toEqual({ width: 1200, height: 630 });
  });

  it('gives every topic its own accent colour', () => {
    const accents = blogCategories.map((category) => coverColors(category).accent);
    expect(new Set(accents).size).toBe(blogCategories.length);
    for (const accent of accents) expect(accent).toMatch(/^#[0-9a-f]{6}$/u);
  });

  it('draws long titles smaller so they still fit', () => {
    const short = coverTitleSize('Rubrics that save time');
    const medium = coverTitleSize('How to Use AI in Your Classroom Without Losing Your Voice');
    const long = coverTitleSize(
      'Cómo usar la IA en el aula sin perder tu voz como docente: guía práctica para maestros de Puerto Rico',
    );
    expect(short).toBeGreaterThan(medium);
    expect(medium).toBeGreaterThan(long);
    expect(long).toBeGreaterThanOrEqual(44);
  });

  it('counts Chinese characters as wide, so a Chinese title is not drawn too big', () => {
    expect(coverTitleSize('如何在课堂上使用人工智能而不失去你作为教师的声音')).toBeLessThan(
      coverTitleSize('Rubrics that save time'),
    );
  });
});
