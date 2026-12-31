import { describe, expect, it } from 'vitest';
import { catalogs, createTranslator, locales } from '@thp/i18n';
import { tourChapters } from './demo-tour.ts';
import { marketingPaths } from './marketing-pages.ts';
import { positions, sentences } from './positioning.ts';

describe('how the site presents TeacherHubPro', () => {
  it('names the six parts of one intelligent education operating system', () => {
    const t = createTranslator('en');
    expect(t('positioning.name')).toBe('The intelligent education operating system');
    expect(positions.map(({ id }) => t(`positioning.${id}Title`))).toEqual([
      'Intelligent curriculum and instructional planning',
      'Continuous learning progress',
      'Actionable instructional interventions',
      'Family learning partnership',
      'Connected educational intelligence',
      'Teacher empowerment and educational improvement',
    ]);
  });

  it('opens the home page with educational intelligence, not lesson planning', () => {
    const t = createTranslator('en');
    expect(t('home.title')).toBe(
      'Know Every Student. Empower Every Teacher. Transform Every Classroom.',
    );
    expect(t('positioning.support')).toBe(
      'The intelligent education operating system that connects curriculum, instruction, assessment, student support and families into one continuous learning experience.',
    );
    expect(t('sampleSchool.tryButton')).toBe('Explore the sample school');
    for (const locale of locales) {
      expect(sentences(createTranslator(locale)('home.title')), locale).toHaveLength(3);
    }
  });

  it('leads each part to a page, or a tour chapter, that exists', () => {
    for (const { href } of positions) {
      const [path = '', chapter] = href.split('#');
      expect(marketingPaths(), href).toContain(path);
      if (chapter !== undefined) {
        expect(
          tourChapters.map((c) => c.id),
          href,
        ).toContain(chapter);
      }
    }
  });

  it('no longer calls it an AI workspace in the home title and footer, in any language', () => {
    for (const locale of locales) {
      const { footer, landing } = catalogs[locale].marketing;
      const name = catalogs[locale].positioning.name;
      const last = name.split(' ').at(-1) ?? name;
      for (const text of [footer.tagline, landing.metaTitle]) {
        expect(text.toLowerCase(), locale).toContain(last.toLowerCase());
      }
    }
  });

  it('keeps the words teachers search for in the pages’ search titles', () => {
    const { features } = catalogs.en.marketing;
    expect(features['lesson-planning'].metaTitle).toContain('lesson planner');
    expect(features.gradebook.metaTitle).toContain('Gradebook');
    expect(features['family-portal'].metaTitle).toContain('Parent portal');
  });

  it('never promises better results', () => {
    const text = JSON.stringify([
      catalogs.en.positioning,
      catalogs.en.marketing.features.interventions,
    ]);
    expect(text).not.toMatch(
      /guarantee|proven|raises? (grades|scores)|improves? (grades|scores)/iu,
    );
  });
});
