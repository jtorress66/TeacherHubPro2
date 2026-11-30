import { defaultLocale } from '@thp/i18n';
import { getAppContainer } from '../../../container.ts';
import { lunchPdfResponse } from '../../../server/lunch-pdf.ts';
import { requireUser } from '../../_lib/auth.ts';

export const dynamic = 'force-dynamic';

/** The signed-in person's school's menu PDF. */
export async function GET(): Promise<Response> {
  const { user } = await requireUser(defaultLocale);
  const pdf = await getAppContainer().readLunchMenuPdf.execute({ actor: user });
  return pdf.ok ? lunchPdfResponse(pdf.value) : new Response(null, { status: 404 });
}
