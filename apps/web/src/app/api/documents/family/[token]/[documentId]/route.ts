import type { SchoolDocumentId } from '@thp/domain';
import { getAppContainer } from '../../../../../../container.ts';
import { documentFileResponse } from '../../../../../../server/document-file.ts';

export const dynamic = 'force-dynamic';

/** A document posted for the family behind a portal link. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string; documentId: string }> },
): Promise<Response> {
  const { token, documentId } = await params;
  const file = await getAppContainer().readFamilyDocument.execute({
    token,
    documentId: documentId as SchoolDocumentId,
  });
  return file.ok
    ? documentFileResponse(file.value)
    : new Response(null, { status: 404, headers: { 'X-Robots-Tag': 'noindex, nofollow' } });
}
