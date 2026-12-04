import { isLanguage, type BlogPostId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { getAppContainer } from '../../../../../container.ts';
import { brandedCoverImage } from '../../../../../components/branded-cover.tsx';
import { currentUser } from '../../../../_lib/auth.ts';

export const dynamic = 'force-dynamic';

/**
 * A post's branded cover in one language, drawn when it has no photo: public once that language
 * version is published; super admins see a draft's too.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ postId: string; locale: string }> },
): Promise<Response> {
  const { postId, locale } = await params;
  if (!isLanguage(locale)) return new Response(null, { status: 404 });
  const signedIn = await currentUser();
  const cover = await getAppContainer().blog.brandedCover.execute({
    postId: postId as BlogPostId,
    locale,
    actor: signedIn?.user ?? null,
  });
  if (!cover.ok) return new Response(null, { status: 404 });
  const t = createTranslator(locale);
  return brandedCoverImage(
    { ...cover.value, topic: t(`blog.categories.${cover.value.category}`) },
    {
      // A draft's cover reaches super admins only, so it is never cached for others.
      'Cache-Control': signedIn === null ? 'public, max-age=3600' : 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  );
}
