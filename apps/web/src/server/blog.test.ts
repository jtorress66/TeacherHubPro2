import { describe, expect, it } from 'vitest';
import { aBlogPost, aBlogTranslation } from '@thp/testing';
import {
  articleData,
  blogBrandedCoverPath,
  blogCoverPath,
  blogFeedUrl,
  feedlyFollowUrl,
  blogPostMetadata,
  blogRss,
  blogSitemapEntries,
  postPath,
} from './blog.ts';

const site = 'https://teacherhubpro.com';
const translation = aBlogTranslation({
  status: 'published',
  title: 'Lesson plans <in> Spanish & more',
  publishedAt: new Date('2026-12-03T12:00:00Z'),
  updatedAt: new Date('2026-12-04T12:00:00Z'),
});
const post = aBlogPost({ coverKey: 'blog/post-1/x', translations: [translation] });
const item = { post, translation };

describe('a blog post for search engines', () => {
  it('has its own title, description, address, published languages and article card', () => {
    const metadata = blogPostMetadata(site, item, [
      { locale: 'en', slug: 'lesson-plans-in-spanish' },
      { locale: 'zh', slug: 'post-abc' },
    ]);
    expect(metadata).toMatchObject({
      title: translation.title,
      description: translation.description,
      alternates: {
        canonical: `${site}/en/blog/lesson-plans-in-spanish`,
        languages: {
          en: `${site}/en/blog/lesson-plans-in-spanish`,
          'zh-Hans': `${site}/zh/blog/post-abc`,
        },
      },
      openGraph: {
        type: 'article',
        url: `${site}/en/blog/lesson-plans-in-spanish`,
        images: [`${site}${blogCoverPath(post.id)}`],
        publishedTime: '2026-12-03T12:00:00.000Z',
        authors: ['Juan Torres'],
      },
    });
  });

  it('describes the article as schema.org data, with its author and publisher', () => {
    expect(articleData(site, item)).toMatchObject({
      '@type': 'BlogPosting',
      headline: translation.title,
      datePublished: '2026-12-03T12:00:00.000Z',
      dateModified: '2026-12-04T12:00:00.000Z',
      inLanguage: 'en',
      author: { '@type': 'Person', name: 'Juan Torres', url: `${site}/en/about` },
      publisher: { '@type': 'Organization', name: 'TeacherHubPro' },
      image: [`${site}${blogCoverPath(post.id)}`],
      mainEntityOfPage: `${site}/en/blog/lesson-plans-in-spanish`,
    });
  });

  it('describes a free resource as a free learning resource at its own address', () => {
    const resource = { post: { ...post, kind: 'resource' as const }, translation };
    expect(postPath('resource', 'es', 'lista')).toBe('/es/resources/lista');
    expect(postPath('article', 'es', 'planes')).toBe('/es/blog/planes');
    expect(articleData(site, resource)).toMatchObject({
      '@type': 'LearningResource',
      name: translation.title,
      isAccessibleForFree: true,
      mainEntityOfPage: `${site}/en/resources/lesson-plans-in-spanish`,
    });
    expect(
      blogPostMetadata(site, resource, [{ locale: 'en', slug: translation.slug }]),
    ).toMatchObject({
      alternates: {
        canonical: `${site}/en/resources/lesson-plans-in-spanish`,
        languages: { en: `${site}/en/resources/lesson-plans-in-spanish` },
      },
    });
    expect(blogSitemapEntries(site, [resource.post]).map((e) => e.url)).toEqual([
      `${site}/en/resources/lesson-plans-in-spanish`,
    ]);
  });

  it('uses the branded cover in the post’s language when the post has no photo', () => {
    const plain = { post: { ...post, coverKey: null }, translation };
    const branded = `${site}/api/blog-cover/${post.id}/en`;
    expect(blogBrandedCoverPath(post.id, 'en')).toBe(`/api/blog-cover/${post.id}/en`);
    expect(articleData(site, plain)).toMatchObject({ image: [branded] });
    expect(blogPostMetadata(site, plain, []).openGraph.images).toEqual([branded]);
  });
});

describe('the RSS feed', () => {
  it('lists each post with its link and date, escaping what the writer typed', () => {
    const xml = blogRss(site, 'en', { title: 'Blog', description: 'Ideas' }, [item]);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<title>Lesson plans &lt;in&gt; Spanish &amp; more</title>');
    expect(xml).toContain(`<link>${site}/en/blog/lesson-plans-in-spanish</link>`);
    expect(xml).toContain('<pubDate>Thu, 03 Dec 2026 12:00:00 GMT</pubDate>');
    expect(xml).toContain('<language>en</language>');
  });
});

describe('following the blog', () => {
  it('gives each language its own feed and a one-click Feedly follow link for it', () => {
    expect(blogFeedUrl(site, 'es')).toBe('https://teacherhubpro.com/es/blog/rss.xml');
    expect(feedlyFollowUrl(blogFeedUrl(site, 'es'))).toBe(
      'https://feedly.com/i/subscription/feed%2Fhttps%3A%2F%2Fteacherhubpro.com%2Fes%2Fblog%2Frss.xml',
    );
  });
});

describe('the blog in the sitemap', () => {
  it('lists each published version once, naming only the published languages', () => {
    const spanish = aBlogTranslation({
      locale: 'es',
      slug: 'planes',
      status: 'published',
      publishedAt: new Date('2026-12-03T12:00:00Z'),
    });
    const draft = aBlogTranslation({ locale: 'fr', slug: 'brouillon' });
    const both = { ...post, translations: [translation, spanish, draft] };
    const entries = blogSitemapEntries(site, [both]);
    expect(entries.map((e) => e.url)).toEqual([
      `${site}/en/blog/lesson-plans-in-spanish`,
      `${site}/es/blog/planes`,
    ]);
    expect(entries[1]?.alternates).toEqual({
      en: `${site}/en/blog/lesson-plans-in-spanish`,
      es: `${site}/es/blog/planes`,
    });
    expect(entries[0]?.lastModified).toEqual(translation.updatedAt);
  });
});
