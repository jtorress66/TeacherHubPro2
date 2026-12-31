import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { PublishedPostItem } from '@thp/application';
import { locales } from '@thp/i18n';
import { homeReading, homeRecords, homeWeek, recordImage } from './home-learning.ts';

const post = (id: string, slugs: Readonly<Record<string, string>>): PublishedPostItem =>
  ({
    post: { id, translations: Object.entries(slugs).map(([locale, slug]) => ({ locale, slug })) },
    translation: { slug: Object.values(slugs)[0] },
  }) as unknown as PublishedPostItem;

describe('the homeschool page', () => {
  it('plans five days for two children, with different start times each day', () => {
    for (const locale of locales) {
      const { days } = homeWeek(locale);
      expect(days, locale).toHaveLength(5);
      for (const { children } of days) {
        expect(children).toHaveLength(2);
        const times = children.flatMap(({ lessons }) => lessons.map(({ time }) => time));
        expect(new Set(times).size).toBe(times.length);
      }
      expect(JSON.stringify(homeWeek(locale)), locale).not.toMatch(/\{\w+\}/u);
    }
  });

  it('gives each child a course at their own pace', () => {
    const { children } = homeWeek('en');
    expect(children.map(({ name, course, progress }) => [name, course, progress])).toEqual([
      ['Sofía · Grade 2', 'Plants and seeds', '3 of 8 lessons finished'],
      ['Daniel · Grade 6', 'The solar system', '7 of 10 lessons finished'],
    ]);
  });

  it('links the homeschool posts it knows, in its own order, by their English address', () => {
    const several =
      'homeschooling-several-ages-at-once-how-to-plan-lessons-for-every-child-without';
    const records = 'homeschool-record-keeping-what-to-track-all-year-and-how-to-keep-it-simple';
    const items = [
      post('other', { en: 'how-to-grade-student-work' }),
      post('b', { es: 'registros-de-la-educacion-en-casa', en: records }),
      post('a', { es: 'educacion-en-casa-con-varias-edades', en: several }),
    ];
    expect(homeReading(items).map((item) => item.post.id)).toEqual(['a', 'b']);
    expect(homeReading([])).toEqual([]);
  });

  it('has a real screen of each record in every language', () => {
    for (const locale of locales) {
      for (const { id } of homeRecords) {
        expect(existsSync(`apps/web/public${recordImage(locale, id)}`), `${locale} ${id}`).toBe(
          true,
        );
      }
    }
  });
});
