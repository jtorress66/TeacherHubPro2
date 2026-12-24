import type { AssistantSubject } from '../assistant/content-request.ts';
import { isGradeLevel, type GradeLevel } from './common-core.ts';
import { officialStandards, type ListPlace, type StandardsBook } from './standards-list.ts';
import { standardsListIds, type StandardsListId } from './standards-list-ids.ts';

/** What a plan is about: where the editor's code lists open. */
export interface StandardsFocus {
  /** The list the plan uses; null when nothing in it tells. */
  readonly list: StandardsListId | null;
  /** The grade the teacher asked for; null when only the codes tell. */
  readonly grade: GradeLevel | null;
  /** The subject and grade to open each list on; none for a list without codes for them. */
  readonly places: Readonly<Partial<Record<StandardsListId, ListPlace>>>;
}

type Places = Partial<Record<StandardsListId, ListPlace>>;

/** The subject and grade a teacher asked the AI for, in every list that has codes for them. */
export function focusOnRequest(
  request: {
    readonly standardsList: StandardsListId;
    readonly subject: AssistantSubject | null;
    readonly grade: GradeLevel;
    readonly standardsCourse?: string;
  },
  book: StandardsBook = officialStandards,
): StandardsFocus {
  const { standardsList: list, subject, grade, standardsCourse } = request;
  const places: Places = {};
  if (subject !== null) {
    for (const id of standardsListIds) {
      const place = book.lists[id]?.placeFor(subject, grade, standardsCourse) ?? null;
      if (place !== null) places[id] = place;
    }
  }
  return { list, grade, places };
}

/**
 * The place most of the codes share; on a tie the class's grade, then the documents' order. A
 * course is never guessed: when several courses tie, only the subject is known.
 */
function sharedPlace(all: readonly ListPlace[], classGrade: string | null): ListPlace | null {
  let best: ListPlace | null = null;
  let bestScore = 0;
  let tied = false;
  for (const place of all) {
    const same = all.filter((p) => p.subject === place.subject && p.grade === place.grade);
    const score = same.length + (place.grade === classGrade ? 0.5 : 0);
    if (score > bestScore) [best, bestScore, tied] = [place, score, false];
    else if (score === bestScore && place.grade !== best?.grade) tied = true;
  }
  return best !== null && tied && !isGradeLevel(best.grade) ? { ...best, grade: '' } : best;
}

/** The subject and grade of the official codes a plan already holds; its list has the most. */
export function focusOnCodes(
  codes: readonly string[],
  classGrade: string | null,
  book: StandardsBook = officialStandards,
): StandardsFocus {
  const places: Places = {};
  let list: StandardsListId | null = null;
  let most = 0;
  for (const id of standardsListIds) {
    const own = codes
      .map((code) => book.lists[id]?.placesOf(code) ?? [])
      .filter((p) => p.length > 0);
    const place = sharedPlace(own.flat(), classGrade);
    if (place === null) continue;
    places[id] = place;
    if (own.length > most) [list, most] = [id, own.length];
  }
  return { list, grade: null, places };
}
