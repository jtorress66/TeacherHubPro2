import type { NextRequest } from 'next/server';
import type { ConsentRequestId } from '@thp/domain';
import { createTranslator, isLocale } from '@thp/i18n';
import { getAppContainer } from '../../../../container.ts';
import { consentCsv } from '../../../../server/consent-view.ts';
import { attachmentDisposition } from '../../../../server/download.ts';
import { requireUser } from '../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../_lib/time-zone.ts';

export const dynamic = 'force-dynamic';

/** A request's record of answers as a CSV file, with the same rules on who sees which students. */
export async function GET(
  request: NextRequest,
  context: { readonly params: Promise<{ requestId: string }> },
): Promise<Response> {
  const requested = request.nextUrl.searchParams.get('locale');
  const locale = isLocale(requested) ? requested : 'en';
  const { user } = await requireUser(locale);
  const { requestId } = await context.params;
  const found = await getAppContainer().getConsentAnswers.execute({
    actor: user,
    requestId: requestId as ConsentRequestId,
  });
  if (!found.ok) return new Response(null, { status: 404 });
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: await teacherTimeZone(),
  });
  const t = createTranslator(locale);
  return new Response(consentCsv(found.value, t, when), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': attachmentDisposition(
        `${t('consent.file')} - ${found.value.request.title}.csv`,
      ),
      'Cache-Control': 'private, no-store',
    },
  });
}
