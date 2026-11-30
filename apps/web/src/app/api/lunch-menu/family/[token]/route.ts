import { getAppContainer } from '../../../../../container.ts';
import { lunchPdfResponse } from '../../../../../server/lunch-pdf.ts';

export const dynamic = 'force-dynamic';

/** The menu PDF of the school behind a family's portal link. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
): Promise<Response> {
  const { token } = await params;
  const pdf = await getAppContainer().readFamilyLunchPdf.execute({ token });
  return pdf.ok
    ? lunchPdfResponse(pdf.value)
    : new Response(null, { status: 404, headers: { 'X-Robots-Tag': 'noindex, nofollow' } });
}
