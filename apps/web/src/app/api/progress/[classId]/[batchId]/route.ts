import type { NextRequest } from 'next/server';
import type { ClassId, ProgressBatchId } from '@thp/domain';
import { createTranslator, isLocale } from '@thp/i18n';
import { getAppContainer } from '../../../../../container.ts';
import { attachmentDisposition } from '../../../../../server/download.ts';
import { progressCsv } from '../../../../../server/progress-view.ts';
import { requireUser } from '../../../../_lib/auth.ts';
import { teacherTimeZone } from '../../../../_lib/time-zone.ts';

export const dynamic = 'force-dynamic';

/** One sending's record of signatures as a CSV file, for the class's teacher or the school. */
export async function GET(
  request: NextRequest,
  context: { readonly params: Promise<{ classId: string; batchId: string }> },
): Promise<Response> {
  const requested = request.nextUrl.searchParams.get('locale');
  const locale = isLocale(requested) ? requested : 'en';
  const { user } = await requireUser(locale);
  const { classId, batchId } = await context.params;
  const found = await getAppContainer().getProgressBatch.execute({
    actor: user,
    classId: classId as ClassId,
    batchId: batchId as ProgressBatchId,
  });
  if (!found.ok) return new Response(null, { status: 404 });
  const when = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: await teacherTimeZone(),
  });
  const t = createTranslator(locale);
  return new Response(progressCsv(found.value, t, when), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': attachmentDisposition(
        `${t('progress.file')} - ${found.value.title}.csv`,
      ),
      'Cache-Control': 'private, no-store',
    },
  });
}
