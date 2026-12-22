import { getAppContainer } from '../../../../../container.ts';

export const dynamic = 'force-dynamic';

/** What the class of this student's link is doing live now, if anything; else a 404. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> {
  const { token } = await params;
  const live = await getAppContainer().findClassLive.execute({ token });
  if (!live.ok) return new Response(null, { status: 404 });
  return Response.json(
    { live: live.value },
    { headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } },
  );
}
