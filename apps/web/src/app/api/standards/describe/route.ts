import { defaultLocale } from '@thp/i18n';
import { getAppContainer } from '../../../../container.ts';
import { describedCodes } from '../../../../server/describe-standards-api.ts';
import { requireUser } from '../../../_lib/auth.ts';

export const dynamic = 'force-dynamic';

/** What the codes in a plan's boxes say in the teacher's own school, for signed-in teachers. */
export async function GET(request: Request): Promise<Response> {
  const { user } = await requireUser(defaultLocale);
  const book = await getAppContainer().getStandardsBook.execute({ actor: user });
  const result = describedCodes(new URL(request.url).searchParams, book);
  if (result.status === 400) return new Response(null, { status: 400 });
  // Not cached: a school can replace its own list at any time.
  return Response.json(result.described, { headers: { 'Cache-Control': 'no-store' } });
}
