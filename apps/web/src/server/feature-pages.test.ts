import { describe, expect, it } from 'vitest';
import { catalogs, locales } from '@thp/i18n';
import { featureCards } from './feature-cards.ts';
import { tourSteps } from './demo-tour.ts';
import { demoVideo } from './demo-videos.ts';
import { featurePage, featurePoints, featureQuestions } from './feature-pages.ts';
import { featureSlugs } from './marketing-pages.ts';
import { positions } from './positioning.ts';

describe('feature pages', () => {
  it('give every feature on the home page its own page (schools have the Schools page)', () => {
    const hrefs = featureCards.map((card) => card.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const card of featureCards) {
      if (card.key === 'schools') expect(card.href).toBe('/enterprise');
      else expect(featureSlugs.map((slug) => `/features/${slug}`)).toContain(card.href);
    }
  });

  it('show each feature’s narrated video and real screenshots from the product tour', () => {
    for (const slug of featureSlugs) {
      const page = featurePage(slug);
      expect(page.chapters.length, slug).toBeGreaterThan(0);
      expect(page.steps.length, slug).toBeGreaterThan(0);
      for (const step of page.steps) {
        expect(
          tourSteps.map((s) => s.id),
          `${slug} ${step}`,
        ).toContain(step);
      }
      for (const locale of locales) {
        for (const chapter of page.chapters) {
          expect(demoVideo(locale, `chapter-${chapter}`), `${slug} ${locale}`).not.toBeNull();
        }
      }
    }
  });

  it('say which part of the whole system they belong to, and every part has a page', () => {
    const used = new Set(featureSlugs.map((slug) => featurePage(slug).position));
    expect([...used].sort()).toEqual(positions.map((position) => position.id).sort());
  });

  it('link three other features, never the page itself', () => {
    for (const slug of featureSlugs) {
      const related = featurePage(slug).related;
      expect(related, slug).toHaveLength(3);
      expect(related, slug).not.toContain(slug);
      for (const other of related) expect(featureSlugs).toContain(other);
    }
  });

  it('have their text, points and questions in all seven languages', () => {
    for (const locale of locales) {
      for (const slug of featureSlugs) {
        const text: Readonly<Record<string, string>> = catalogs[locale].marketing.features[slug];
        for (const key of ['title', 'intro', 'metaTitle', 'metaDescription']) {
          expect(text[key]?.trim(), `${locale} ${slug} ${key}`).toBeTruthy();
        }
        for (const n of featurePoints) {
          expect(text[`p${n}Title`]?.trim(), `${locale} ${slug} p${n}`).toBeTruthy();
          expect(text[`p${n}Text`]?.trim(), `${locale} ${slug} p${n}`).toBeTruthy();
        }
        for (const n of featureQuestions) {
          expect(text[`faq${n}Q`]?.trim(), `${locale} ${slug} faq${n}`).toBeTruthy();
          expect(text[`faq${n}A`]?.trim(), `${locale} ${slug} faq${n}`).toBeTruthy();
        }
      }
    }
  });
});
