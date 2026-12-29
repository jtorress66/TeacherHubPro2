import type { Insertable, Selectable } from 'kysely';
import {
  aiWorkStates,
  assistantSubjects,
  gradeLevels,
  languages,
  standardsListIds,
  type ClassId,
  type Course,
  type CourseAttempt,
  type CourseAttemptId,
  type CourseId,
  type CourseLesson,
  type CourseLessonId,
  type CourseUnitId,
  type LessonContent,
  type LessonSources,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { CourseAttemptsTable, CourseLessonsTable, CoursesTable } from '../schema.ts';
import { oneOf, readJson, toJson, type Row, type TimedRowMapper } from './columns.ts';

type Fields = Readonly<Record<string, unknown>>;

const fail = (column: string): Error => new Error(`Unexpected value in ${column}`);

const fields = (value: unknown, column: string): Fields => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw fail(column);
  return value as Fields;
};

const list = (value: unknown, column: string): readonly unknown[] => {
  if (!Array.isArray(value)) throw fail(column);
  return value;
};

/** A unit as stored: its lessons by id, in order; what they hold is in their own rows. */
export interface StoredUnit {
  readonly id: CourseUnitId;
  readonly title: string;
  readonly lessonIds: readonly CourseLessonId[];
}

export const storedUnits = (value: unknown): readonly StoredUnit[] =>
  list(readJson(value), 'courses.units').map((item) => {
    const { id, title, lessonIds } = fields(item, 'courses.units');
    if (typeof id !== 'string' || typeof title !== 'string') throw fail('courses.units');
    return {
      id: id as CourseUnitId,
      title,
      lessonIds: list(lessonIds, 'courses.units') as readonly CourseLessonId[],
    };
  });

export const courseToRow = (course: Course): Required<Insertable<CoursesTable>> => ({
  id: course.id,
  school_id: course.schoolId,
  teacher_id: course.teacherId,
  title: course.title,
  description: course.description,
  subject: course.subject,
  grade: course.grade,
  language: course.language,
  standards_list: course.standardsList,
  standards_course: course.standardsCourse,
  in_order: course.inOrder,
  units: toJson(
    course.units.map(({ id, title, lessons }) => ({
      id,
      title,
      lessonIds: lessons.map((lesson) => lesson.id),
    })),
  ),
  created_at: course.createdAt,
  updated_at: course.updatedAt,
});

export function courseFromRows(
  row: Selectable<CoursesTable>,
  lessons: readonly CourseLesson[],
  classIds: readonly ClassId[],
): Course {
  const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  return {
    id: row.id as CourseId,
    schoolId: row.school_id as SchoolId,
    teacherId: row.teacher_id as UserId,
    title: row.title,
    description: row.description,
    subject: oneOf(assistantSubjects, row.subject, 'courses.subject'),
    grade: oneOf(gradeLevels, row.grade, 'courses.grade'),
    language: oneOf(languages, row.language, 'courses.language'),
    standardsList: oneOf(standardsListIds, row.standards_list, 'courses.standards_list'),
    standardsCourse: row.standards_course,
    inOrder: row.in_order,
    units: storedUnits(row.units).map(({ id, title, lessonIds }) => ({
      id,
      title,
      lessons: lessonIds.flatMap((lessonId) => byId.get(lessonId) ?? []),
    })),
    classIds,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** The content was checked by the domain before it was saved; here only its shape is. */
function contentOf(value: unknown): LessonContent {
  const column = 'course_lessons.content';
  const content = fields(readJson(value), column);
  if (typeof content.title !== 'string' || typeof content.minutes !== 'number') throw fail(column);
  for (const part of ['standards', 'parts', 'items', 'checks']) list(content[part], column);
  return content as unknown as LessonContent;
}

function sourcesOf(value: unknown): Pick<LessonSources, 'found' | 'unconfirmed' | 'own'> {
  const column = 'course_lessons.sources';
  const sources = fields(readJson(value), column);
  for (const part of ['found', 'unconfirmed', 'own']) list(sources[part], column);
  return sources as unknown as Pick<LessonSources, 'found' | 'unconfirmed' | 'own'>;
}

export const lessonToRow = (
  schoolId: SchoolId,
  courseId: CourseId,
  lesson: CourseLesson,
): Row<CourseLessonsTable> => ({
  id: lesson.id,
  school_id: schoolId,
  course_id: courseId,
  content: toJson({
    title: lesson.title,
    objective: lesson.objective,
    minutes: lesson.minutes,
    standards: lesson.standards,
    parts: lesson.parts,
    items: lesson.items,
    checks: lesson.checks,
  } satisfies LessonContent),
  ready: lesson.ready,
  by_ai: lesson.byAi,
  writing: lesson.writing,
  writing_since: lesson.writingSince,
  source_search: lesson.sources.search,
  searched_at: lesson.sources.searchedAt,
  sources: toJson({
    found: lesson.sources.found,
    unconfirmed: lesson.sources.unconfirmed,
    own: lesson.sources.own,
  }),
});

export const lessonFromRow = (row: Selectable<CourseLessonsTable>): CourseLesson => ({
  id: row.id as CourseLessonId,
  ...contentOf(row.content),
  ready: row.ready,
  byAi: row.by_ai,
  writing: oneOf(aiWorkStates, row.writing, 'course_lessons.writing'),
  writingSince: row.writing_since,
  sources: {
    search: oneOf(aiWorkStates, row.source_search, 'course_lessons.source_search'),
    searchedAt: row.searched_at,
    ...sourcesOf(row.sources),
  },
});

export const courseAttemptMapper: TimedRowMapper<CourseAttempt, CourseAttemptsTable> = {
  toRow: (attempt) => ({
    id: attempt.id,
    school_id: attempt.schoolId,
    course_id: attempt.courseId,
    lesson_id: attempt.lessonId,
    student_id: attempt.studentId,
    answers: toJson(attempt.answers),
    score: attempt.score,
    total: attempt.total,
    at: attempt.at,
  }),
  fromRow: (row) => ({
    id: row.id as CourseAttemptId,
    schoolId: row.school_id as SchoolId,
    courseId: row.course_id as CourseId,
    lessonId: row.lesson_id as CourseLessonId,
    studentId: row.student_id as StudentId,
    answers: list(readJson(row.answers), 'course_attempts.answers').map((answer) =>
      typeof answer === 'number' ? answer : null,
    ),
    score: row.score,
    total: row.total,
    at: row.at,
  }),
};
