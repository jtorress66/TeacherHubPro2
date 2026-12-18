import type { NextRequest } from 'next/server';
import { createTranslator, isLocale } from '@thp/i18n';
import { getAppContainer } from '../../../../container.ts';
import { attachmentDisposition } from '../../../../server/download.ts';
import { accessLogCsv } from '../../../../server/privacy-view.ts';
import { requireUser } from '../../../_lib/auth.ts';

export const dynamic = 'force-dynamic';

/** The school's access log as a CSV file, for whoever may see it in the privacy center. */
export async function GET(request: NextRequest): Promise<Response> {
  const requested = request.nextUrl.searchParams.get('locale');
  const locale = isLocale(requested) ? requested : 'en';
  const { user, school } = await requireUser(locale);
  if (!school.preview) return new Response(null, { status: 404 });
  const found = await getAppContainer().listRecordViews.execute({ actor: user });
  if (!found.ok) return new Response(null, { status: 404 });
  const t = createTranslator(locale);
  return new Response(accessLogCsv(found.value, t), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': attachmentDisposition(`${t('skills.privacyAccessFile')}.csv`),
      'Cache-Control': 'private, no-store',
    },
  });
}
