import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { PublishedPostItem } from '@thp/application';
import type { BlogCategory } from '@thp/domain';
import { locales } from '@thp/i18n';
import { aBlogPost, aBlogTranslation } from '@thp/testing';
import { freeToolSlugs, toolImage } from './marketing-pages.ts';
import { articleCompanions, byTopic, isByFounder, printableFor, sourcesFor } from './reading.ts';

const item = (slug: string, category: BlogCategory = 'grading'): PublishedPostItem => {
  const spanish = aBlogTranslation({ locale: 'es', slug: `es-${slug}`, status: 'published' });
  const english = aBlogTranslation({ locale: 'en', slug, status: 'published' });
  return {
    post: aBlogPost({ category, translations: [spanish, english] }),
    translation: spanish,
  };
};

const grading = 'how-to-grade-student-work-faster-with-ai-grading-and-still-give-meaningful';
const rubric = 'writing-rubric-template-for-grading-essays-and-projects-printable';

describe('the printable that goes with an article', () => {
  it('is the one chosen for it, found by its English address in any language', () => {
    const resources = [item('newest-on-grading'), item(rubric)];
    expect(printableFor(item(grading).post, resources)?.translation.slug).toBe(`es-${rubric}`);
  });

  it('is the newest on the same topic for an article without one, or when it was taken down', () => {
    const resources = [item('a-lesson', 'lesson-planning'), item('newest-on-grading')];
    for (const slug of ['a-new-article', grading]) {
      expect(printableFor(item(slug).post, resources)?.translation.slug).toBe(
        'es-newest-on-grading',
      );
    }
    expect(printableFor(item('a-new-article', 'schools').post, resources)).toBeNull();
  });
});

describe('where to read more', () => {
  it('gives secure links with who published each, and nothing for an article without sources', () => {
    expect(sourcesFor(item(grading).post).map(({ title }) => title)).toEqual([
      'The Power of Feedback',
    ]);
    expect(sourcesFor(item('a-new-article').post)).toEqual([]);
    for (const slug of Object.keys(articleCompanions)) {
      for (const { title, from, url } of sourcesFor(item(slug).post)) {
        expect(url).toMatch(/^https:\/\//u);
        expect(title && from).not.toBe('');
      }
    }
  });
});

describe('the byline', () => {
  it('shows the founder’s biography only for the founder', () => {
    expect(isByFounder({ author: 'Juan Torres' })).toBe(true);
    expect(isByFounder({ author: 'A guest teacher' })).toBe(false);
  });
});

describe('free resources by topic', () => {
  it('follow the topics’ order and leave out empty topics', () => {
    const topics = byTopic([
      item('for-families', 'families'),
      item('for-home', 'homeschooling'),
      item('a-plan', 'lesson-planning'),
      item('for-home-2', 'homeschooling'),
    ]);
    expect(topics.map(({ category, items }) => [category, items.length])).toEqual([
      ['lesson-planning', 1],
      ['homeschooling', 2],
      ['families', 1],
    ]);
  });
});

describe('the free tools’ pictures', () => {
  it('are real screens in every language', () => {
    for (const locale of locales) {
      for (const slug of freeToolSlugs) {
        expect(existsSync(`apps/web/public${toolImage(locale, slug)}`), `${locale} ${slug}`).toBe(
          true,
        );
      }
    }
  });
});
