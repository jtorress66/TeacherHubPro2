import { getAppContainer } from '../../../../../container.ts';

export const dynamic = 'force-dynamic';

/** The logo of the school behind a family's portal link, shown at the top of their portal. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> {
  const { token } = await params;
  const logo = await getAppContainer().readFamilySchoolLogo.execute({ token });
  if (!logo.ok || logo.value === null) {
    return new Response(null, { status: 404, headers: { 'X-Robots-Tag': 'noindex, nofollow' } });
  }
  return new Response(new Blob([logo.value.bytes.slice()], { type: logo.value.contentType }), {
    headers: {
      'Content-Type': logo.value.contentType,
      // The address changes with each new logo (?v=), so the browser may keep it a while.
      'Cache-Control': 'private, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    },
  });
}
