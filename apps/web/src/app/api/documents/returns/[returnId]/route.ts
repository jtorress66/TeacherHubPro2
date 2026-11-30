import type { ReturnedFormId } from '@thp/domain';
import { defaultLocale } from '@thp/i18n';
import { getAppContainer } from '../../../../../container.ts';
import { documentFileResponse } from '../../../../../server/document-file.ts';
import { requireUser } from '../../../../_lib/auth.ts';

export const dynamic = 'force-dynamic';

/** A file a family sent back, for staff who may review it; each opening is logged. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ returnId: string }> },
): Promise<Response> {
  const { user } = await requireUser(defaultLocale);
  const { returnId } = await params;
  const file = await getAppContainer().openReturnedForm.execute({
    actor: user,
    returnId: returnId as ReturnedFormId,
  });
  return file.ok ? documentFileResponse(file.value) : new Response(null, { status: 404 });
}
