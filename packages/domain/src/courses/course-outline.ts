import type { CourseLessonId, CourseUnitId } from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, requiredText, type ValidationError } from '../shared/validation.ts';
import {
  courseLimits,
  emptyLesson,
  lessonsOf,
  type Course,
  type CourseLesson,
  type CourseUnit,
} from './course.ts';

type Checked<T> = Result<T, ValidationError>;
type Direction = 'up' | 'down';

/** One change to a course's outline, as one button or one short form on its page asks for it. */
export type OutlineChange =
  | { readonly kind: 'add_unit'; readonly id: CourseUnitId; readonly title: string }
  | { readonly kind: 'rename_unit'; readonly unitId: CourseUnitId; readonly title: string }
  | { readonly kind: 'move_unit'; readonly unitId: CourseUnitId; readonly to: Direction }
  | { readonly kind: 'delete_unit'; readonly unitId: CourseUnitId }
  | {
      readonly kind: 'add_lesson';
      readonly unitId: CourseUnitId;
      readonly id: CourseLessonId;
      readonly title: string;
    }
  | { readonly kind: 'move_lesson'; readonly lessonId: CourseLessonId; readonly to: Direction }
  | { readonly kind: 'delete_lesson'; readonly lessonId: CourseLessonId };

const swapped = <T>(items: readonly T[], from: number, to: number): readonly T[] => {
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
};

/** A lesson moves past its neighbor; at the edge of its unit, into the unit beside it. */
function moveLesson(
  units: readonly CourseUnit[],
  lessonId: CourseLessonId,
  to: Direction,
): readonly CourseUnit[] {
  const u = units.findIndex((unit) => unit.lessons.some((lesson) => lesson.id === lessonId));
  const unit = units[u];
  if (unit === undefined) return units;
  const at = unit.lessons.findIndex((lesson) => lesson.id === lessonId);
  const next = to === 'up' ? at - 1 : at + 1;
  if (next >= 0 && next < unit.lessons.length) {
    return units.map((one) =>
      one === unit ? { ...one, lessons: swapped(one.lessons, at, next) } : one,
    );
  }
  const beside = units[to === 'up' ? u - 1 : u + 1];
  const lesson = unit.lessons[at];
  if (beside === undefined || lesson === undefined) return units;
  return units.map((one) => {
    if (one === unit) return { ...one, lessons: one.lessons.filter((l) => l !== lesson) };
    if (one !== beside) return one;
    return {
      ...one,
      lessons: to === 'up' ? [...one.lessons, lesson] : [lesson, ...one.lessons],
    };
  });
}

function changed(course: Course, change: OutlineChange): Checked<readonly CourseUnit[]> {
  const { units } = course;
  switch (change.kind) {
    case 'add_unit': {
      if (units.length >= courseLimits.units.max) return invalid('unitTitle', 'not_allowed');
      const title = requiredText('unitTitle', change.title, courseLimits.title);
      return title.ok ? ok([...units, { id: change.id, title: title.value, lessons: [] }]) : title;
    }
    case 'rename_unit': {
      const title = requiredText('unitTitle', change.title, courseLimits.title);
      if (!title.ok) return title;
      return ok(units.map((u) => (u.id === change.unitId ? { ...u, title: title.value } : u)));
    }
    case 'move_unit': {
      const at = units.findIndex((unit) => unit.id === change.unitId);
      const next = change.to === 'up' ? at - 1 : at + 1;
      return ok(at < 0 || next < 0 || next >= units.length ? units : swapped(units, at, next));
    }
    case 'delete_unit':
      return ok(units.filter((unit) => unit.id !== change.unitId));
    case 'add_lesson': {
      const unit = units.find((one) => one.id === change.unitId);
      if (unit === undefined) return invalid('unit', 'not_allowed');
      if (lessonsOf(course).length >= courseLimits.lessons) {
        return invalid('lessonTitle', 'not_allowed');
      }
      const title = requiredText('lessonTitle', change.title, courseLimits.title);
      if (!title.ok) return title;
      const lesson = emptyLesson(change.id, { title: title.value });
      return ok(
        units.map((one) => (one === unit ? { ...one, lessons: [...one.lessons, lesson] } : one)),
      );
    }
    case 'move_lesson':
      return ok(moveLesson(units, change.lessonId, change.to));
    case 'delete_lesson':
      return ok(
        units.map((unit) => ({
          ...unit,
          lessons: unit.lessons.filter((lesson) => lesson.id !== change.lessonId),
        })),
      );
  }
}

/** The course with one change to its outline. */
export function editOutline(course: Course, change: OutlineChange, now: Date): Checked<Course> {
  const units = changed(course, change);
  return units.ok ? ok({ ...course, units: units.value, updatedAt: now }) : units;
}

/** The course's own words, and whether lessons open one after another. */
export function editCourseDetails(
  course: Course,
  input: {
    readonly title: string;
    readonly description: string | null;
    readonly inOrder: boolean;
  },
  now: Date,
): Checked<Course> {
  const title = requiredText('title', input.title, courseLimits.title);
  if (!title.ok) return title;
  const description = optionalText('description', input.description, courseLimits.description);
  if (!description.ok) return description;
  return ok({
    ...course,
    title: title.value,
    description: description.value,
    inOrder: input.inOrder,
    updatedAt: now,
  });
}

/** The course with one of its lessons replaced. */
export const withLesson = (course: Course, lesson: CourseLesson): Course => ({
  ...course,
  units: course.units.map((unit) => ({
    ...unit,
    lessons: unit.lessons.map((one) => (one.id === lesson.id ? lesson : one)),
  })),
});
