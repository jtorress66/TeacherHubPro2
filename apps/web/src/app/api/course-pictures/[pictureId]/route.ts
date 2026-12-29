import { defaultLocale } from '@thp/i18n';
import { getAppContainer } from '../../../../container.ts';
import { pictureResponse } from '../../../../server/picture-response.ts';
import { requireUser } from '../../../_lib/auth.ts';

export const dynamic = 'force-dynamic';

/** One of the teacher's own course pictures; anything else is a 404. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ pictureId: string }> },
): Promise<Response> {
  const { user } = await requireUser(defaultLocale);
  const { pictureId } = await params;
  const file = await getAppContainer().getCoursePicture.execute({ actor: user, fileId: pictureId });
  return pictureResponse(file.ok ? file.value : null);
}
