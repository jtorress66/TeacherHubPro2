import { defaultLocale } from '@thp/i18n';
import { requireUser } from '../../../_lib/auth.ts';
import { stateCodesFor } from '../../../../server/state-standards-api.ts';

export const dynamic = 'force-dynamic';

/** A state's codes for one subject and grade (or course), for signed-in teachers. */
export async function GET(request: Request): Promise<Response> {
  await requireUser(defaultLocale);
  const result = stateCodesFor(new URL(request.url).searchParams);
  if (result.status === 400) return new Response(null, { status: 400 });
  return Response.json(result.codes, { headers: { 'Cache-Control': 'private, max-age=3600' } });
}
