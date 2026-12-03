import type { BlogPostId } from '@thp/domain';
import { getAppContainer } from '../../../../container.ts';
import { currentUser } from '../../../_lib/auth.ts';

export const dynamic = 'force-dynamic';

/** A blog post's cover image: public once a version is published; super admins see drafts' too. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ postId: string }> },
): Promise<Response> {
  const { postId } = await params;
  const signedIn = await currentUser();
  const file = await getAppContainer().blog.cover.execute({
    postId: postId as BlogPostId,
    actor: signedIn?.user ?? null,
  });
  if (!file.ok) return new Response(null, { status: 404 });
  return new Response(new Blob([file.value.bytes.slice()], { type: file.value.contentType }), {
    headers: {
      'Content-Type': file.value.contentType,
      // A draft's cover reaches super admins only, so it is never cached for others.
      'Cache-Control': signedIn === null ? 'public, max-age=3600' : 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
