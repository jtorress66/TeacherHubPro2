import { describe, expect, it } from 'vitest';
import { catalogs, locales } from '@thp/i18n';
import { aboutMessage, aboutPurpose, aboutSections, aboutValues } from './about-page.ts';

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

  it('states the mission, the vision and the eight core values in all seven languages', () => {
    expect(aboutValues).toHaveLength(8);
    for (const locale of locales) {
      const about: Readonly<Record<string, string>> = catalogs[locale].about;
      const values = aboutValues.map(({ id }) => about[`value_${id}`]);
      expect(new Set(values).size, locale).toBe(8);
      const texts = aboutPurpose.flatMap((id) => [about[`${id}Title`], about[id]]);
      for (const text of [...values, ...texts]) expect(text?.trim(), locale).toBeTruthy();
    }
  });

  it('keeps the strategy’s own words for the mission and the vision', () => {
    const { mission, vision } = catalogs.en.about;
    expect(mission).toBe(
      'To empower educators and transform learning through intelligent, accessible, and responsible technology that reduces administrative burdens, strengthens instructional effectiveness, supports individual student growth, and connects the entire educational community.',
    );
    expect(vision).toBe(
      'To become a globally recognized intelligent education ecosystem that transforms how teaching and learning are planned, delivered, assessed, and continuously improved, while preserving the essential human connection at the heart of education.',
    );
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
