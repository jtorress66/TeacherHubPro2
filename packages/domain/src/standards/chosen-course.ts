import type { AssistantSubject } from '../assistant/content-request.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, type ValidationError } from '../shared/validation.ts';
import type { GradeLevel } from './common-core.ts';
import { standardsLists } from './standards-list.ts';
import { type StandardsListId } from './standards-list-ids.ts';

/**
 * The high school course whose codes the AI may cite, for a list that goes by course. It is asked
 * for where a grade has several, never guessed; null where the list goes by grade.
 */
export function chosenCourse(request: {
  readonly standardsList: StandardsListId;
  readonly subject: AssistantSubject | null;
  readonly grade: GradeLevel;
  readonly course?: string | null | undefined;
}): Result<string | null, ValidationError> {
  const { standardsList: id, subject, grade, course } = request;
  if (id === 'own' || subject === null) return ok(null);
  const courses = standardsLists[id].coursesFor(subject, grade);
  const [first] = courses;
  if (first === undefined) return ok(null);
  if (courses.length === 1) return ok(first.id);
  if (course === undefined || course === null || course === '') {
    return invalid('standardsCourse', 'required');
  }
  return courses.some((c) => c.id === course)
    ? ok(course)
    : invalid('standardsCourse', 'not_allowed');
}
