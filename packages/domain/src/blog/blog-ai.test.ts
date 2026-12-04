import { describe, expect, it } from 'vitest';
import { autoPostJobKind, blogAiEstimateMicros, blogJobKinds, siteLinkFor } from '../index.ts';

describe('the blog’s AI jobs', () => {
  it('are five kinds of background work, the assistant having one per kind of post', () => {
    expect(blogJobKinds).toEqual({
      topics: 'blog.topics',
      draft: 'blog.draft',
      translate: 'blog.translate',
      auto: 'blog.auto',
      autoResource: 'blog.resource',
    });
    expect(autoPostJobKind).toEqual({ article: 'blog.auto', resource: 'blog.resource' });
  });

  it('estimate their cost before starting, so the monthly cap is never passed', () => {
    expect(blogAiEstimateMicros({ kind: 'topics' })).toBe(30_000);
    expect(blogAiEstimateMicros({ kind: 'draft' })).toBe(150_000);
    expect(blogAiEstimateMicros({ kind: 'translate', languages: 3 })).toBe(300_000);
  });
});

describe('links a drafted post may use', () => {
  it('are the site’s own pages, moved to the post’s language', () => {
    expect(siteLinkFor('/en/free-tools/rubric-maker', 'es')).toBe('/es/free-tools/rubric-maker');
    expect(siteLinkFor('/fr/pricing', 'de')).toBe('/de/pricing');
    expect(siteLinkFor('/en', 'it')).toBe('/it');
    expect(siteLinkFor('/en/resources', 'es')).toBe('/es/resources');
  });

  it('are nothing else: other sites, unknown pages and the app are refused', () => {
    expect(siteLinkFor('https://example.org', 'en')).toBeNull();
    expect(siteLinkFor('/en/made-up-page', 'en')).toBeNull();
    expect(siteLinkFor('/en/app/gradebook', 'en')).toBeNull();
  });
});
