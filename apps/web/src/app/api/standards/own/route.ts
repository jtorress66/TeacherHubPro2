import { defaultLocale } from '@thp/i18n';
import { getAppContainer } from '../../../../container.ts';
import { ownCodesFor } from '../../../../server/own-standards-api.ts';
import { requireUser } from '../../../_lib/auth.ts';

export const dynamic = 'force-dynamic';

/** The signed-in teacher's own school's codes for one subject and grade. */
export async function GET(request: Request): Promise<Response> {
  const { user } = await requireUser(defaultLocale);
  const book = await getAppContainer().getStandardsBook.execute({ actor: user });
  const result = ownCodesFor(book, new URL(request.url).searchParams);
  if (result.status === 400) return new Response(null, { status: 400 });
  // Not cached: a school can replace its list at any time.
  return Response.json(result.codes, { headers: { 'Cache-Control': 'no-store' } });
}
