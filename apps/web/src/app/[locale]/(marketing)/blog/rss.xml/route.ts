import { createTranslator, isLocale } from '@thp/i18n';
import { getAppContainer } from '../../../../../container.ts';
import { blogRss } from '../../../../../server/blog.ts';

export const dynamic = 'force-dynamic';

/** The blog in one language as an RSS feed, for feed readers. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string }> },
): Promise<Response> {
  const { locale } = await params;
  if (!isLocale(locale)) return new Response(null, { status: 404 });
  const t = createTranslator(locale);
  const app = getAppContainer();
  const items = await app.blog.listPublished.execute({ locale, limit: 30 });
  const xml = blogRss(
    app.appUrl,
    locale,
    { title: t('blog.metaTitle'), description: t('blog.metaDescription') },
    items.ok ? items.value : [],
  );
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600',
    },
  });
}
