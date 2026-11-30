import type { SchoolDocumentId } from '@thp/domain';
import { defaultLocale } from '@thp/i18n';
import { getAppContainer } from '../../../../container.ts';
import { documentFileResponse } from '../../../../server/document-file.ts';
import { requireUser } from '../../../_lib/auth.ts';

export const dynamic = 'force-dynamic';

/** A document the signed-in staff member can see. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ documentId: string }> },
): Promise<Response> {
  const { user } = await requireUser(defaultLocale);
  const { documentId } = await params;
  const file = await getAppContainer().openSchoolDocument.execute({
    actor: user,
    documentId: documentId as SchoolDocumentId,
  });
  return file.ok ? documentFileResponse(file.value) : new Response(null, { status: 404 });
}
