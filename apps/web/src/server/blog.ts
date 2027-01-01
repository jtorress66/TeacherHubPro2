import {
  blogSection,
  type BlogKind,
  type BlogPost,
  type BlogPostId,
  type Language,
} from '@thp/domain';
import type { PublishedPostItem } from '@thp/application';
import { isByFounder } from './reading.ts';

// What the blog tells search engines and feed readers about a post.

/** A post's page: /blog for articles, /resources for free resources. */
export const postPath = (kind: BlogKind, locale: Language, slug: string): string =>
  `/${locale}/${blogSection(kind)}/${slug}`;

export const blogPath = (locale: Language, slug: string): string =>
  postPath('article', locale, slug);

/** A post's cover photo, served only once a version is published (or to super admins). */
export const blogCoverPath = (postId: BlogPostId): string => `/api/blog-cover/${postId}`;

/** The cover the site draws for a post without a photo, with the title in that language. */
export const blogBrandedCoverPath = (postId: BlogPostId, locale: Language): string =>
  `/api/blog-cover/${postId}/${locale}`;

/** The post's cover in a language: its photo when it has one, otherwise the branded cover. */
export const postCoverPath = (post: BlogPost, locale: Language): string =>
  post.coverKey === null ? blogBrandedCoverPath(post.id, locale) : blogCoverPath(post.id);

/** How search engines name each language; the Chinese pages are in simplified characters. */
const hreflang = (locale: Language): string => (locale === 'zh' ? 'zh-Hans' : locale);

const coverOf = (site: string, item: PublishedPostItem): string[] => [
  `${site}${postCoverPath(item.post, item.translation.locale)}`,
];

/** The post page's metadata: its published languages only, and an article sharing card. */
export function blogPostMetadata(
  site: string,
  item: PublishedPostItem,
  alternates: readonly { readonly locale: Language; readonly slug: string }[],
) {
  const { post, translation } = item;
  const url = `${site}${postPath(post.kind, translation.locale, translation.slug)}`;
  return {
    title: translation.title,
    description: translation.description,
    alternates: {
      canonical: url,
      languages: Object.fromEntries(
        alternates.map((a) => [
          hreflang(a.locale),
          `${site}${postPath(post.kind, a.locale, a.slug)}`,
        ]),
      ),
    },
    openGraph: {
      title: translation.title,
      description: translation.description,
      url,
      siteName: 'TeacherHubPro',
      type: 'article' as const,
      locale: translation.locale,
      images: coverOf(site, item),
      publishedTime: translation.publishedAt?.toISOString(),
      modifiedTime: translation.updatedAt.toISOString(),
      authors: [post.author],
    },
  };
}

/** How schema.org names each kind: a blog post, or a free learning resource. */
const schemaKinds: Readonly<Record<BlogKind, Readonly<Record<string, unknown>>>> = {
  article: { '@type': 'BlogPosting' },
  resource: { '@type': 'LearningResource', isAccessibleForFree: true },
};

/** schema.org data for the post page: a BlogPosting, or a free LearningResource. */
export function articleData(site: string, item: PublishedPostItem) {
  const { post, translation } = item;
  return {
    '@context': 'https://schema.org',
    ...schemaKinds[post.kind],
    name: translation.title,
    headline: translation.title,
    description: translation.description,
    image: coverOf(site, item),
    datePublished: translation.publishedAt?.toISOString(),
    dateModified: translation.updatedAt.toISOString(),
    inLanguage: translation.locale,
    author: {
      '@type': 'Person',
      name: post.author,
      ...(isByFounder(post) ? { url: `${site}/${translation.locale}/about` } : {}),
    },
    publisher: {
      '@type': 'Organization',
      name: 'TeacherHubPro',
      url: site,
      logo: { '@type': 'ImageObject', url: `${site}/icon.png` },
    },
    mainEntityOfPage: `${site}${postPath(post.kind, translation.locale, translation.slug)}`,
  };
}

const escapeXml = (text: string): string =>
  text
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;');

/** The blog's RSS feed in one language, as a full address for feed readers. */
export const blogFeedUrl = (site: string, locale: Language): string =>
  `${site}/${locale}/blog/rss.xml`;

/** Opens Feedly with this feed ready to follow in one click. */
export const feedlyFollowUrl = (feedUrl: string): string =>
  `https://feedly.com/i/subscription/feed${encodeURIComponent(`/${feedUrl}`)}`;

/** The blog in one language as an RSS 2.0 feed, newest first. */
export function blogRss(
  site: string,
  locale: Language,
  channel: { readonly title: string; readonly description: string },
  items: readonly PublishedPostItem[],
): string {
  const entries = items.map(({ translation }) => {
    const link = `${site}${blogPath(locale, translation.slug)}`;
    return [
      '    <item>',
      `      <title>${escapeXml(translation.title)}</title>`,
      `      <link>${link}</link>`,
      `      <guid isPermaLink="true">${link}</guid>`,
      `      <description>${escapeXml(translation.description)}</description>`,
      ...(translation.publishedAt === null
        ? []
        : [`      <pubDate>${translation.publishedAt.toUTCString()}</pubDate>`]),
      '    </item>',
    ].join('\n');
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    '  <channel>',
    `    <title>${escapeXml(channel.title)}</title>`,
    `    <link>${site}/${locale}/blog</link>`,
    `    <description>${escapeXml(channel.description)}</description>`,
    `    <language>${locale}</language>`,
    ...entries,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}

export interface BlogSitemapEntry {
  readonly url: string;
  readonly lastModified: Date;
  readonly alternates: Readonly<Record<string, string>>;
}

/** Every published language version of the posts, each naming the others as alternates. */
export function blogSitemapEntries(site: string, posts: readonly BlogPost[]): BlogSitemapEntry[] {
  return posts.flatMap((post) => {
    const published = post.translations.filter((t) => t.status === 'published');
    const alternates = Object.fromEntries(
      published.map((t) => [hreflang(t.locale), `${site}${postPath(post.kind, t.locale, t.slug)}`]),
    );
    return published.map((t) => ({
      url: `${site}${postPath(post.kind, t.locale, t.slug)}`,
      lastModified: t.updatedAt,
      alternates,
    }));
  });
}
