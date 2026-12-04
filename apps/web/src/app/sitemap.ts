import type { MetadataRoute } from 'next';
import { blogKinds } from '@thp/domain';
import { locales } from '@thp/i18n';
import { getAppContainer } from '../container.ts';
import { blogSitemapEntries } from '../server/blog.ts';
import { sitemapEntries } from '../server/marketing-pages.ts';

export const dynamic = 'force-dynamic';

/** Every public page in every language, then every published post and free resource. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const app = getAppContainer();
  const lists = await Promise.all(
    locales.flatMap((locale) =>
      blogKinds.map((kind) => app.blog.listPublished.execute({ locale, kind })),
    ),
  );
  const posts = new Map(
    lists.flatMap((list) => (list.ok ? list.value : [])).map(({ post }) => [post.id, post]),
  );
  return [
    ...sitemapEntries(app.appUrl).map((entry) => ({
      url: entry.url,
      alternates: { languages: { ...entry.alternates } },
    })),
    ...blogSitemapEntries(app.appUrl, [...posts.values()]).map((entry) => ({
      url: entry.url,
      lastModified: entry.lastModified,
      alternates: { languages: { ...entry.alternates } },
    })),
  ];
}
