import { describe, expect, it } from 'vitest';
import { catalogs, locales } from '@thp/i18n';
import { aboutMessage, aboutSections } from './about-page.ts';

describe('the About page', () => {
  it('shows every section and paragraph of the founder’s biography', () => {
    expect(aboutSections.map((section) => section.id)).toEqual([
      's1',
      's2',
      's3',
      's4',
      's5',
      's6',
    ]);
    expect(aboutSections.map((section) => section.paragraphs.length)).toEqual([9, 5, 4, 5, 5, 6]);
  });

  it('has every paragraph, filled in, in all seven languages', () => {
    for (const locale of locales) {
      const about: Readonly<Record<string, string>> = catalogs[locale].about;
      for (const section of aboutSections) {
        expect(about[`${section.id}Title`]?.trim()).not.toBe('');
        for (const key of [...section.paragraphs, ...aboutMessage])
          expect(about[key]?.trim()).not.toBe('');
      }
    }
  });

  it('keeps the founder’s own English words', () => {
    const about = catalogs.en.about;
    expect(about.s1p8).toBe(
      'Why, in an era of remarkable technological advancement, are teachers still spending so much of their personal time performing tasks that technology could help simplify?',
    );
    expect(about.m5).toMatch(/^TeacherHubPro is my contribution to that vision\./u);
    expect(about.motto).toBe('Empowering Teachers. Enhancing Education. Transforming the Future.');
  });
});
