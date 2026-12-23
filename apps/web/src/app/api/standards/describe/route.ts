import { defaultLocale } from '@thp/i18n';
import { requireUser } from '../../../_lib/auth.ts';
import { describedCodes } from '../../../../server/describe-standards-api.ts';

export const dynamic = 'force-dynamic';

/** What the codes in a plan's boxes say, for signed-in teachers. */
export async function GET(request: Request): Promise<Response> {
  await requireUser(defaultLocale);
  const result = describedCodes(new URL(request.url).searchParams);
  if (result.status === 400) return new Response(null, { status: 400 });
  return Response.json(result.described, { headers: { 'Cache-Control': 'private, max-age=3600' } });
}
