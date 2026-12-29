import type { CourseId } from '@thp/domain';
import { getAppContainer } from '../../../../../../../../container.ts';
import { pictureResponse } from '../../../../../../../../server/picture-response.ts';

export const dynamic = 'force-dynamic';

/** A picture in a lesson the student may open, from their own link; anything else is a 404. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string; courseId: string; pictureId: string }> },
): Promise<Response> {
  const { token, courseId, pictureId } = await params;
  const file = await getAppContainer().getStudentCoursePicture.execute({
    token,
    courseId: courseId as CourseId,
    fileId: pictureId,
  });
  return pictureResponse(file.ok ? file.value : null);
}
