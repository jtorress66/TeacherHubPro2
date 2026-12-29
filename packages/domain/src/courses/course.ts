import { assistantSubjects, type AssistantSubject } from '../assistant/content-request.ts';
import type { Source } from '../assistant/sources.ts';
import { isPlaceholder, validateContent } from '../games/content.ts';
import { isPictureId } from '../games/game-picture.ts';
import type { LessonCheck } from '../learning/learning-path.ts';
import type {
  AssignmentId,
  ClassId,
  CourseId,
  CourseLessonId,
  CourseUnitId,
  GameId,
  PresentationId,
  SchoolId,
  UserId,
} from '../shared/ids.ts';
import type { Language } from '../shared/language.ts';
import { ok, type Result } from '../shared/result.ts';
import {
  invalid,
  isWholeNumberIn,
  optionalText,
  outOfRange,
  requiredText,
  type ValidationError,
} from '../shared/validation.ts';
import type { GradeLevel } from '../standards/common-core.ts';
import type { StandardsListId } from '../standards/standards-list-ids.ts';
import type { StandardInfo, StandardsBook } from '../standards/standards-list.ts';
import { wholeOf } from '../standards/whole-standard.ts';
import { checkCoursePicture, isShown, type CoursePicture } from './course-picture.ts';

// A course: units of lessons a teacher builds and shares with classes. A lesson is a reading with
// pictures, the teacher's own presentations, assignments and games, and practice questions.

export const courseLimits = {
  title: 150,
  description: 600,
  objective: 300,
  units: { min: 1, max: 12 },
  lessonsPerUnit: { min: 1, max: 12 },
  lessons: 60,
  minutes: { min: 5, max: 180 },
  parts: 24,
  partText: 4000,
  checks: 10,
  items: 12,
  standards: 30,
  code: 60,
  ownSources: 12,
} as const;

/** One piece of a lesson's reading, in order: words or a picture. */
export type LessonPart =
  | { readonly id: string; readonly kind: 'text'; readonly text: string }
  | { readonly id: string; readonly kind: 'picture'; readonly picture: CoursePicture };

/** A practice question, with a picture when it asks about one. */
export interface CourseCheck extends LessonCheck {
  readonly picture: CoursePicture | null;
}

/** The teacher's own work a lesson opens. */
export type CourseItem =
  | { readonly kind: 'presentation'; readonly id: PresentationId }
  | { readonly kind: 'assignment'; readonly id: AssignmentId }
  | { readonly kind: 'game'; readonly id: GameId };
export const courseItemKinds = ['presentation', 'assignment', 'game'] as const;

/** A book, page or website the teacher names. */
export interface OwnSource {
  readonly title: string;
  readonly url: string | null;
}

/** Work the AI is doing on a lesson in the background, or that it could not finish. */
export const aiWorkStates = ['none', 'working', 'failed'] as const;
export type AiWork = (typeof aiWorkStates)[number];

export interface LessonSources {
  readonly search: AiWork;
  readonly searchedAt: Date | null;
  /** Pages on trusted sites that support the lesson. */
  readonly found: readonly Source[];
  /** What the search could not confirm, for the teacher only. */
  readonly unconfirmed: readonly string[];
  readonly own: readonly OwnSource[];
}

/** What the teacher edits on a lesson's page. */
export interface LessonContent {
  readonly title: string;
  readonly objective: string | null;
  readonly minutes: number;
  readonly standards: readonly string[];
  readonly parts: readonly LessonPart[];
  readonly items: readonly CourseItem[];
  readonly checks: readonly CourseCheck[];
}

export interface CourseLesson extends LessonContent {
  readonly id: CourseLessonId;
  /** The teacher checked it. Students only ever see ready lessons. */
  readonly ready: boolean;
  /** The AI wrote it at least once. */
  readonly byAi: boolean;
  readonly writing: AiWork;
  readonly writingSince: Date | null;
  readonly sources: LessonSources;
}

export interface CourseUnit {
  readonly id: CourseUnitId;
  readonly title: string;
  readonly lessons: readonly CourseLesson[];
}

export interface Course {
  readonly id: CourseId;
  readonly schoolId: SchoolId;
  readonly teacherId: UserId;
  readonly title: string;
  readonly description: string | null;
  readonly subject: AssistantSubject;
  readonly grade: GradeLevel;
  readonly language: Language;
  readonly standardsList: StandardsListId;
  /** The high school course of a list that goes by course. */
  readonly standardsCourse: string | null;
  /** Students finish a lesson before the next one opens. */
  readonly inOrder: boolean;
  readonly units: readonly CourseUnit[];
  /** The classes it is shared with. */
  readonly classIds: readonly ClassId[];
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

type Checked<T> = Result<T, ValidationError>;

export const noSources: LessonSources = {
  search: 'none',
  searchedAt: null,
  found: [],
  unconfirmed: [],
  own: [],
};

/** A lesson with a name and nothing in it yet. */
export const emptyLesson = (
  id: CourseLessonId,
  outline: Pick<LessonContent, 'title'> & Partial<LessonContent>,
): CourseLesson => ({
  id,
  objective: null,
  minutes: 30,
  standards: [],
  parts: [],
  items: [],
  checks: [],
  ...outline,
  ready: false,
  byAi: false,
  writing: 'none',
  writingSince: null,
  sources: noSources,
});

export const isCourseSubject = (value: string): value is AssistantSubject =>
  (assistantSubjects as readonly string[]).includes(value);

/** Every lesson, in the order students take them. */
export const lessonsOf = (course: Pick<Course, 'units'>): readonly CourseLesson[] =>
  course.units.flatMap((unit) => unit.lessons);

/** The lessons students see. */
export const readyLessons = (course: Pick<Course, 'units'>): readonly CourseLesson[] =>
  lessonsOf(course).filter((lesson) => lesson.ready);

export const findLesson = (
  course: Pick<Course, 'units'>,
  lessonId: CourseLessonId,
): CourseLesson | null => lessonsOf(course).find((lesson) => lesson.id === lessonId) ?? null;

/** Work not finished after this long was cut off; it may be asked again. */
const workTimeoutMs = 15 * 60 * 1000;

/** The work as it stands now: work cut off long ago reads as failed. */
export const workNow = (work: AiWork, since: Date | null, now: Date): AiWork =>
  work === 'working' && (since === null || now.getTime() - since.getTime() > workTimeoutMs)
    ? 'failed'
    : work;

/** The codes once each, without blanks. */
export function checkLessonStandards(
  field: string,
  codes: readonly string[],
): Checked<readonly string[]> {
  const kept = [...new Set(codes.map((code) => code.trim()).filter((code) => code !== ''))];
  if (kept.length > courseLimits.standards) return invalid(field, 'too_long');
  if (kept.some((code) => code.length > courseLimits.code)) return invalid(field, 'too_long');
  return ok(kept);
}

function checkPart(field: string, part: LessonPart): Checked<LessonPart | null> {
  if (!isPictureId(part.id)) return invalid(field, 'invalid_format');
  if (part.kind === 'picture') {
    const picture = checkCoursePicture(field, part.picture);
    return picture.ok ? ok({ id: part.id, kind: 'picture', picture: picture.value }) : picture;
  }
  const text = optionalText(field, part.text, courseLimits.partText);
  if (!text.ok) return text;
  return ok(text.value === null ? null : { id: part.id, kind: 'text', text: text.value });
}

/** The games' quiz rules look at a whole quiz, so one question is checked beside plain ones. */
const besides = [
  { prompt: '1?', options: ['1', '2'], answer: 0 },
  { prompt: '2?', options: ['1', '2'], answer: 1 },
  { prompt: '3?', options: ['3', '4'], answer: 0 },
];

function checkQuestion(field: string, check: CourseCheck): Checked<CourseCheck> {
  const options = check.options.map((option) => option.trim());
  const right = options[check.answer] ?? '';
  if (check.prompt.trim() === '' || right === '') return invalid(field, 'required');
  const filled = options.filter((option) => option !== '');
  const question = { prompt: check.prompt.trim(), options: filled, answer: filled.indexOf(right) };
  const valid = validateContent({ kind: 'questions', items: [question, ...besides] });
  if (!valid.ok) return invalid(valid.error.field.replace(/^items\.\d+/u, field), valid.error.code);
  if (check.picture === null) return ok({ ...question, picture: null });
  const picture = checkCoursePicture(field, check.picture);
  return picture.ok ? ok({ ...question, picture: picture.value }) : picture;
}

/** Practice questions follow the games' quiz rules: real choices, the answer among them. */
function checkQuestions(checks: readonly CourseCheck[]): Checked<readonly CourseCheck[]> {
  if (checks.length > courseLimits.checks) return invalid('checks', 'too_long');
  const kept: CourseCheck[] = [];
  for (const [index, check] of checks.entries()) {
    const checked = checkQuestion(`checks.${String(index)}`, check);
    if (!checked.ok) return checked;
    kept.push(checked.value);
  }
  return ok(kept);
}

/** Checks everything a teacher (or the AI) put in a lesson. Blank pieces of reading are dropped. */
export function checkLessonContent(input: LessonContent): Checked<LessonContent> {
  const title = requiredText('title', input.title, courseLimits.title);
  if (!title.ok) return title;
  if (isPlaceholder(title.value)) return invalid('title', 'not_allowed');
  const objective = optionalText('objective', input.objective, courseLimits.objective);
  if (!objective.ok) return objective;
  if (!isWholeNumberIn(input.minutes, courseLimits.minutes)) {
    return outOfRange('minutes', courseLimits.minutes);
  }
  const standards = checkLessonStandards('standards', input.standards);
  if (!standards.ok) return standards;
  if (input.parts.length > courseLimits.parts) return invalid('parts', 'too_long');
  const parts: LessonPart[] = [];
  for (const [index, part] of input.parts.entries()) {
    const checked = checkPart(`parts.${String(index)}`, part);
    if (!checked.ok) return checked;
    if (checked.value !== null) parts.push(checked.value);
  }
  if (input.items.length > courseLimits.items) return invalid('items', 'too_long');
  const items = input.items.filter(
    (item, i) => input.items.findIndex((o) => o.kind === item.kind && o.id === item.id) === i,
  );
  const checks = checkQuestions(input.checks);
  if (!checks.ok) return checks;
  return ok({
    title: title.value,
    objective: objective.value,
    minutes: input.minutes,
    standards: standards.value,
    parts,
    items,
    checks: checks.value,
  });
}

/** Whether a student would find something to read, see or do. */
export const hasContent = (lesson: Pick<LessonContent, 'parts' | 'items' | 'checks'>): boolean =>
  lesson.items.length > 0 ||
  lesson.checks.length > 0 ||
  lesson.parts.some((part) => part.kind === 'text' || isShown(part.picture));

/** The teacher's changes. A lesson that lost everything in it is no longer ready. */
export function editLesson(lesson: CourseLesson, input: LessonContent): Checked<CourseLesson> {
  const content = checkLessonContent(input);
  if (!content.ok) return content;
  const next = { ...lesson, ...content.value };
  return ok({ ...next, ready: next.ready && hasContent(next) });
}

/** The teacher says a lesson is ready for students, or takes it back. */
export function setReady(lesson: CourseLesson, ready: boolean): Checked<CourseLesson> {
  if (ready && !hasContent(lesson)) return invalid('parts', 'required');
  return ok({ ...lesson, ready });
}

/** What the AI writes: the reading with its pictures, and the questions. */
export type LessonDraft = Pick<LessonContent, 'parts' | 'checks'>;

/** The AI's writing in place of the lesson's; the teacher checks it before students see it. */
export function writeLesson(lesson: CourseLesson, draft: LessonDraft): Checked<CourseLesson> {
  const content = checkLessonContent({ ...lesson, ...draft });
  if (!content.ok) return content;
  return ok({
    ...lesson,
    ...content.value,
    ready: false,
    byAi: true,
    writing: 'none',
    writingSince: null,
  });
}

type Pictured = Pick<LessonContent, 'parts' | 'checks'>;

/** Every picture of a lesson: in its reading, then on its questions. */
export const picturesIn = (lesson: Pictured): readonly CoursePicture[] => [
  ...lesson.parts.flatMap((part) => (part.kind === 'picture' ? [part.picture] : [])),
  ...lesson.checks.flatMap(({ picture }) => (picture === null ? [] : [picture])),
];

/** The files of a lesson's pictures. */
export const pictureFilesIn = (lesson: Pictured): readonly string[] =>
  picturesIn(lesson).flatMap(({ figure }) => (figure.kind === 'image' ? [figure.fileId] : []));

/** The same lesson with each picture changed. */
export const withPictures = <T extends Pictured>(
  lesson: T,
  change: (picture: CoursePicture) => CoursePicture,
): T => ({
  ...lesson,
  parts: lesson.parts.map((part) =>
    part.kind === 'picture' ? { ...part, picture: change(part.picture) } : part,
  ),
  checks: lesson.checks.map((check) =>
    check.picture === null ? check : { ...check, picture: change(check.picture) },
  ),
});

const webAddress = /^https?:\/\/[^\s]+\.[^\s]+$/iu;
const maxUrlLength = 500;

/** Adds a source the teacher names: a title, and a web address when it has one. */
export function addOwnSource(
  lesson: CourseLesson,
  input: { readonly title: string; readonly url: string | null },
): Checked<CourseLesson> {
  const title = requiredText('sourceTitle', input.title);
  if (!title.ok) return title;
  const url = optionalText('sourceUrl', input.url, maxUrlLength);
  if (!url.ok) return url;
  if (url.value !== null && !webAddress.test(url.value)) {
    return invalid('sourceUrl', 'invalid_format');
  }
  const { own } = lesson.sources;
  if (own.length >= courseLimits.ownSources) return invalid('sourceTitle', 'not_allowed');
  return ok({
    ...lesson,
    sources: { ...lesson.sources, own: [...own, { title: title.value, url: url.value }] },
  });
}

/** Takes one source off, found or the teacher's own. */
export const removeSource = (
  lesson: CourseLesson,
  source: { readonly from: 'found' | 'own'; readonly title: string; readonly url: string | null },
): CourseLesson => {
  const isIt = (one: { readonly title: string; readonly url: string | null }) =>
    one.title === source.title && one.url === source.url;
  const { found, own } = lesson.sources;
  return {
    ...lesson,
    sources: {
      ...lesson.sources,
      ...(source.from === 'found'
        ? { found: found.filter((one) => !isIt(one)) }
        : { own: own.filter((one) => !isIt(one)) }),
    },
  };
};

/** The words of a lesson, for finding sources that support it. */
export const lessonWords = (lesson: Pick<LessonContent, 'parts'>): string =>
  lesson.parts.flatMap((part) => (part.kind === 'text' ? [part.text] : [])).join('\n\n');

export interface CourseCoverage {
  /** The list has codes for the course's subject and grade. */
  readonly listed: boolean;
  /** Standards of the list that a lesson teaches, then any other code a lesson names. */
  readonly covered: readonly StandardInfo[];
  /** Standards of the list no lesson teaches yet. */
  readonly missing: readonly StandardInfo[];
}

/** Which standards of its list a course teaches. A lettered part counts with its standard. */
export function courseCoverage(
  course: Pick<Course, 'units' | 'standardsList' | 'standardsCourse' | 'subject' | 'grade'>,
  book: StandardsBook,
): CourseCoverage {
  const list = book.lists[course.standardsList];
  const listed = list?.codesFor(course.subject, course.grade, course.standardsCourse) ?? [];
  const codes = new Set(listed.map(({ code }) => code));
  const all = [...new Set([...codes].map((code) => wholeOf(code, codes)))];
  const taught = new Set(
    lessonsOf(course)
      .flatMap((lesson) => lesson.standards)
      .map((code) => wholeOf(code, codes)),
  );
  const others = [...taught].filter((code) => !codes.has(code));
  return {
    listed: all.length > 0,
    covered: [...all.filter((code) => taught.has(code)), ...others].map(book.describe),
    missing: all.filter((code) => !taught.has(code)).map(book.describe),
  };
}
