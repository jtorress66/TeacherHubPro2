import type { AssistantSubject } from '../assistant/content-request.ts';
import type { CourseId, CourseLessonId, CourseUnitId, SchoolId, UserId } from '../shared/ids.ts';
import { isLanguage, type Language } from '../shared/language.ts';
import { ok, type Result } from '../shared/result.ts';
import {
  invalid,
  isWholeNumberIn,
  optionalText,
  outOfRange,
  requiredText,
  type ValidationError,
} from '../shared/validation.ts';
import { chosenCourse } from '../standards/chosen-course.ts';
import { isGradeLevel, type GradeLevel } from '../standards/common-core.ts';
import { isStandardsListId, type StandardsListId } from '../standards/standards-list-ids.ts';
import type { StandardsBook } from '../standards/standards-list.ts';
import {
  courseLimits,
  emptyLesson,
  isCourseSubject,
  type Course,
  type CourseLesson,
} from './course.ts';

export const outlineRanges = {
  units: { min: 1, max: 8, default: 3 },
  lessonsPerUnit: { min: 1, max: 6, default: 3 },
  notes: 500,
} as const;

/** What a new course is about, whoever writes its outline. */
export interface CourseBasics {
  readonly title: string;
  readonly subject: AssistantSubject;
  readonly grade: GradeLevel;
  readonly language: Language;
  readonly standardsList: StandardsListId;
  readonly standardsCourse: string | null;
  readonly units: number;
}

/** What the AI is asked for: nothing about a class or a student. */
export interface CourseOutlineRequest extends CourseBasics {
  readonly lessonsPerUnit: number;
  /** What the teacher wants the course to include. */
  readonly notes: string | null;
}

export interface CourseRequestInput {
  readonly title: string;
  readonly subject: string;
  readonly grade: string;
  readonly language: string;
  readonly standardsList: string;
  readonly standardsCourse?: string | null;
  readonly units?: number;
  readonly lessonsPerUnit?: number;
  readonly notes?: string | null;
}

type Checked<T> = Result<T, ValidationError>;

/** Checks what the teacher asked for; a high school course is asked, never guessed. */
export function createCourseRequest(
  input: CourseRequestInput,
  book: StandardsBook,
): Checked<CourseOutlineRequest> {
  const title = requiredText('title', input.title, courseLimits.title);
  if (!title.ok) return title;
  const { subject, grade, language, standardsList } = input;
  if (subject === '') return invalid('subject', 'required');
  if (!isCourseSubject(subject)) return invalid('subject', 'invalid_format');
  if (grade === '') return invalid('grade', 'required');
  if (!isGradeLevel(grade)) return invalid('grade', 'invalid_format');
  if (!isLanguage(language)) return invalid('language', 'invalid_format');
  if (!isStandardsListId(standardsList) || book.lists[standardsList] === undefined) {
    return invalid('standardsList', 'not_allowed');
  }
  const course = chosenCourse({ standardsList, subject, grade, course: input.standardsCourse });
  if (!course.ok) return course;
  const units = input.units ?? outlineRanges.units.default;
  if (!isWholeNumberIn(units, outlineRanges.units)) {
    return outOfRange('units', outlineRanges.units);
  }
  const lessonsPerUnit = input.lessonsPerUnit ?? outlineRanges.lessonsPerUnit.default;
  if (!isWholeNumberIn(lessonsPerUnit, outlineRanges.lessonsPerUnit)) {
    return outOfRange('lessonsPerUnit', outlineRanges.lessonsPerUnit);
  }
  const notes = optionalText('notes', input.notes, outlineRanges.notes);
  if (!notes.ok) return notes;
  return ok({
    title: title.value,
    subject,
    grade,
    language,
    standardsList,
    standardsCourse: course.value,
    units,
    lessonsPerUnit,
    notes: notes.value,
  });
}

/** An outline as the AI suggests it: names, goals and standards, with nothing written yet. */
export interface CourseOutlineDraft {
  readonly description: string | null;
  readonly units: readonly {
    readonly title: string;
    readonly lessons: readonly {
      readonly title: string;
      readonly objective: string | null;
      readonly minutes: number;
      readonly standards: readonly string[];
    }[];
  }[];
}

export interface NewCourseFacts {
  readonly id: CourseId;
  readonly schoolId: SchoolId;
  readonly teacherId: UserId;
  readonly now: Date;
  readonly nextId: () => string;
}

const cut = (text: string, max: number) => text.trim().slice(0, max).trim();

/** A course from an outline, not shared with anyone. Its lessons are still to be written. */
export function courseFromOutline(
  basics: CourseBasics,
  outline: CourseOutlineDraft,
  facts: NewCourseFacts,
): Course {
  const clampMinutes = (minutes: number) =>
    Number.isFinite(minutes)
      ? Math.min(courseLimits.minutes.max, Math.max(courseLimits.minutes.min, Math.round(minutes)))
      : 30;
  const lessonOf = (lesson: CourseOutlineDraft['units'][number]['lessons'][number]): CourseLesson =>
    emptyLesson(facts.nextId() as CourseLessonId, {
      title: cut(lesson.title, courseLimits.title),
      objective: lesson.objective === null ? null : cut(lesson.objective, courseLimits.objective),
      minutes: clampMinutes(lesson.minutes),
      standards: lesson.standards.slice(0, courseLimits.standards),
    });
  return {
    id: facts.id,
    schoolId: facts.schoolId,
    teacherId: facts.teacherId,
    title: basics.title,
    description:
      outline.description === null ? null : cut(outline.description, courseLimits.description),
    subject: basics.subject,
    grade: basics.grade,
    language: basics.language,
    standardsList: basics.standardsList,
    standardsCourse: basics.standardsCourse,
    inOrder: false,
    units: outline.units.map((unit) => ({
      id: facts.nextId() as CourseUnitId,
      title: cut(unit.title, courseLimits.title),
      lessons: unit.lessons.map(lessonOf),
    })),
    classIds: [],
    createdAt: facts.now,
    updatedAt: facts.now,
  };
}
