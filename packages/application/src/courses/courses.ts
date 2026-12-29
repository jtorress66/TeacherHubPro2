import {
  copyCourse,
  courseCoverage,
  courseFromOutline,
  createCourseRequest,
  editCourseDetails,
  editOutline,
  findLesson,
  hasContent,
  invalid,
  lessonsOf,
  ok,
  pictureFilesIn,
  readyLessons,
  type Class,
  type ClassId,
  type Course,
  type CourseCoverage,
  type CourseId,
  type CourseItem,
  type CourseLesson,
  type CourseLessonId,
  type CourseRequestInput,
  type CourseSummary,
  type CourseUnitId,
  type OutlineChange,
  type Result,
  type StandardsBook,
  type User,
} from '@thp/domain';
import type {
  AssignmentRepository,
  ClassRepository,
  Clock,
  CourseRepository,
  FileStore,
  GameRepository,
  IdGenerator,
  PresentationRepository,
} from '@thp/ports';
import { findOwned } from '../assistant/owned.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { schoolBook, type SchoolBookDeps } from '../standards/school-book.ts';
import { copyPictureFiles, deletePictureFiles } from './course-pictures.ts';

// A teacher's courses. A course is private to the teacher who made it; students of the classes it
// is shared with see its ready lessons from their own link.

export interface CourseDeps {
  readonly courses: CourseRepository;
}

export interface CourseRef {
  readonly actor: User;
  readonly courseId: CourseId;
}

export interface CourseLessonRef extends CourseRef {
  readonly lessonId: CourseLessonId;
}

export const findCourse = (
  deps: CourseDeps,
  { actor, courseId }: CourseRef,
): Promise<Result<Course, UseCaseError>> => findOwned<Course>(deps.courses, actor, courseId);

/** One of the teacher's lessons, and its course. */
export async function findCourseLesson(
  deps: CourseDeps,
  input: CourseLessonRef,
): Promise<Result<{ readonly course: Course; readonly lesson: CourseLesson }, UseCaseError>> {
  const course = await findCourse(deps, input);
  if (!course.ok) return course;
  const lesson = findLesson(course.value, input.lessonId);
  return lesson === null ? fail('not_found') : ok({ course: course.value, lesson });
}

/** The teacher's courses, last changed first. */
export class ListCourses {
  constructor(private readonly deps: CourseDeps) {}

  async execute(input: { readonly actor: User }): Promise<readonly CourseSummary[]> {
    return this.deps.courses.listByTeacher(input.actor.schoolId, input.actor.id);
  }
}

/** Starts a course the teacher outlines themselves: named units, with no lessons yet. */
export class CreateCourse {
  constructor(
    private readonly deps: CourseDeps &
      SchoolBookDeps & { readonly ids: IdGenerator; readonly clock: Clock },
  ) {}

  async execute(
    input: CourseRequestInput & {
      readonly actor: User;
      /** What to call a unit, in the course's language, such as "Unit 1". */
      readonly unitName: (n: number) => string;
    },
  ): Promise<Result<Course, UseCaseError>> {
    const { actor, unitName } = input;
    const request = createCourseRequest(input, await schoolBook(this.deps, actor.schoolId));
    if (!request.ok) return request;
    const units = Array.from({ length: request.value.units }, (_, i) => ({
      title: unitName(i + 1),
      lessons: [],
    }));
    const course = courseFromOutline(
      request.value,
      { description: null, units },
      {
        id: this.deps.ids.next() as CourseId,
        schoolId: actor.schoolId,
        teacherId: actor.id,
        now: this.deps.clock.now(),
        nextId: () => this.deps.ids.next(),
      },
    );
    await this.deps.courses.save(course);
    return ok(course);
  }
}

/** Something to look at before (or after) students see the course. */
export interface CourseChecks {
  /** Lessons with nothing in them yet. */
  readonly empty: number;
  /** Lessons with something in them that the teacher has not said are ready. */
  readonly toCheck: number;
  /** Lessons without a standard, where the list has some for the course. */
  readonly noStandards: number;
  readonly noSources: number;
  /** Assignments and games only some of the course's classes can open. */
  readonly partlyHidden: readonly string[];
}

export interface CourseView {
  readonly course: Course;
  readonly coverage: CourseCoverage;
  readonly checks: CourseChecks;
  /** The teacher's active classes, to share it with. */
  readonly classes: readonly Class[];
  readonly book: StandardsBook;
}

interface MaterialDeps {
  readonly classes: ClassRepository;
  readonly presentations: Pick<PresentationRepository, 'listByTeacher'>;
  readonly assignments: Pick<AssignmentRepository, 'listByClass'>;
  readonly games: Pick<GameRepository, 'listByTeacher'>;
}

/** Something the teacher made that a lesson can open. */
export type CourseMaterial = CourseItem & {
  readonly title: string;
  /** The class it belongs to: only its students can open it. Null for a presentation. */
  readonly classId: ClassId | null;
  readonly className: string | null;
};

/** The teacher's presentations, then the assignments and games of their classes. */
export async function loadMaterials(deps: MaterialDeps, actor: User): Promise<CourseMaterial[]> {
  const [presentations, classes, games] = await Promise.all([
    deps.presentations.listByTeacher(actor.schoolId, actor.id),
    deps.classes.listByTeacher(actor.schoolId, actor.id),
    deps.games.listByTeacher(actor.schoolId, actor.id),
  ]);
  const active = classes.filter((cls) => cls.archivedAt === null);
  const names = new Map(classes.map((cls) => [cls.id, cls.name]));
  const assignments = await Promise.all(
    active.map((cls) => deps.assignments.listByClass(actor.schoolId, cls.id)),
  );
  return [
    ...presentations.map(({ id, name }): CourseMaterial => ({
      kind: 'presentation',
      id,
      title: name,
      classId: null,
      className: null,
    })),
    ...assignments.flat().map(({ id, title, classId }): CourseMaterial => ({
      kind: 'assignment',
      id: id,
      title,
      classId,
      className: names.get(classId) ?? null,
    })),
    // A game not shared with a class has no students who can open it.
    ...games.flatMap(({ id, title, classId }): CourseMaterial[] =>
      classId === null
        ? []
        : [{ kind: 'game', id, title, classId, className: names.get(classId) ?? null }],
    ),
  ];
}

function checksOf(
  course: Course,
  coverage: CourseCoverage,
  materials: readonly CourseMaterial[],
): CourseChecks {
  const lessons = lessonsOf(course);
  const count = (has: (lesson: CourseLesson) => boolean) => lessons.filter(has).length;
  const used = lessons.flatMap((lesson) => lesson.items);
  const hidden = materials.filter(
    (material) =>
      material.classId !== null &&
      used.some((item) => item.kind === material.kind && item.id === material.id) &&
      course.classIds.some((classId) => classId !== material.classId),
  );
  return {
    empty: count((lesson) => !hasContent(lesson)),
    toCheck: count((lesson) => hasContent(lesson) && !lesson.ready),
    noStandards: coverage.listed ? count((lesson) => lesson.standards.length === 0) : 0,
    noSources: count(
      ({ sources, parts }) =>
        parts.length > 0 && sources.found.length === 0 && sources.own.length === 0,
    ),
    partlyHidden: [...new Set(hidden.map((material) => material.title))],
  };
}

/** A course as its teacher opens it: its outline, its standards and what is left to do. */
export class GetCourse {
  constructor(private readonly deps: CourseDeps & SchoolBookDeps & MaterialDeps) {}

  async execute(input: CourseRef): Promise<Result<CourseView, UseCaseError>> {
    const found = await findCourse(this.deps, input);
    if (!found.ok) return found;
    const course = found.value;
    const { actor } = input;
    const [book, classes, materials] = await Promise.all([
      schoolBook(this.deps, actor.schoolId),
      this.deps.classes.listByTeacher(actor.schoolId, actor.id),
      loadMaterials(this.deps, actor),
    ]);
    const coverage = courseCoverage(course, book);
    return ok({
      course,
      coverage,
      checks: checksOf(course, coverage, materials),
      classes: classes.filter((cls) => cls.archivedAt === null),
      book,
    });
  }
}

export class UpdateCourseDetails {
  constructor(private readonly deps: CourseDeps & { readonly clock: Clock }) {}

  async execute(
    input: CourseRef & {
      readonly title: string;
      readonly description: string | null;
      readonly inOrder: boolean;
    },
  ): Promise<Result<Course, UseCaseError>> {
    const found = await findCourse(this.deps, input);
    if (!found.ok) return found;
    const edited = editCourseDetails(found.value, input, this.deps.clock.now());
    if (!edited.ok) return edited;
    await this.deps.courses.save(edited.value);
    return edited;
  }
}

/** A change as its button or form sends it; new units and lessons get their id here. */
export type OutlineRequest =
  | Exclude<OutlineChange, { kind: 'add_unit' | 'add_lesson' }>
  | { readonly kind: 'add_unit'; readonly title: string }
  | { readonly kind: 'add_lesson'; readonly unitId: CourseUnitId; readonly title: string };

/** Adds, renames, moves or deletes one unit or lesson. */
export class ChangeCourseOutline {
  constructor(
    private readonly deps: CourseDeps & {
      readonly ids: IdGenerator;
      readonly clock: Clock;
      readonly files: FileStore;
    },
  ) {}

  private change(request: OutlineRequest): OutlineChange {
    if (request.kind === 'add_unit') {
      return { ...request, id: this.deps.ids.next() as CourseUnitId };
    }
    if (request.kind === 'add_lesson') {
      return { ...request, id: this.deps.ids.next() as CourseLessonId };
    }
    return request;
  }

  async execute(
    input: CourseRef & { readonly change: OutlineRequest },
  ): Promise<Result<Course, UseCaseError>> {
    const found = await findCourse(this.deps, input);
    if (!found.ok) return found;
    const edited = editOutline(found.value, this.change(input.change), this.deps.clock.now());
    if (!edited.ok) return edited;
    await this.deps.courses.save(edited.value);
    const kept = new Set(lessonsOf(edited.value).map((lesson) => lesson.id));
    const gone = lessonsOf(found.value).filter((lesson) => !kept.has(lesson.id));
    await deletePictureFiles(this.deps.files, found.value, gone.flatMap(pictureFilesIn));
    return edited;
  }
}

/**
 * Shares a course with exactly these classes of the teacher's; with none, students stop seeing
 * it. It needs one ready lesson first, so students never open an empty course.
 */
export class ShareCourse {
  constructor(
    private readonly deps: CourseDeps & {
      readonly classes: ClassRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(
    input: CourseRef & { readonly classIds: readonly ClassId[] },
  ): Promise<Result<Course, UseCaseError>> {
    const found = await findCourse(this.deps, input);
    if (!found.ok) return found;
    const { actor } = input;
    const mine = await this.deps.classes.listByTeacher(actor.schoolId, actor.id);
    const classIds = [...new Set(input.classIds)];
    if (classIds.some((id) => !mine.some((cls) => cls.id === id && cls.archivedAt === null))) {
      return invalid('classIds', 'not_allowed');
    }
    if (classIds.length > 0 && readyLessons(found.value).length === 0) {
      return invalid('classIds', 'required');
    }
    const shared: Course = { ...found.value, classIds, updatedAt: this.deps.clock.now() };
    await this.deps.courses.save(shared);
    return ok(shared);
  }
}

/** Copies a course for another class or year, with its own pictures and nobody's progress. */
export class CopyCourse {
  constructor(
    private readonly deps: CourseDeps & {
      readonly ids: IdGenerator;
      readonly clock: Clock;
      readonly files: FileStore;
    },
  ) {}

  async execute(
    input: CourseRef & { readonly title: string },
  ): Promise<Result<Course, UseCaseError>> {
    const found = await findCourse(this.deps, input);
    if (!found.ok) return found;
    const { ids, clock, files } = this.deps;
    const fileCopies = await copyPictureFiles(
      files,
      ids,
      found.value,
      lessonsOf(found.value).flatMap(pictureFilesIn),
    );
    const copy = copyCourse(found.value, {
      id: ids.next() as CourseId,
      title: input.title,
      now: clock.now(),
      nextId: () => ids.next(),
      fileCopies,
    });
    await this.deps.courses.save(copy);
    return ok(copy);
  }
}

/** Deletes a course, its pictures and what students did in it. The materials it used stay. */
export class DeleteCourse {
  constructor(private readonly deps: CourseDeps & { readonly files: FileStore }) {}

  async execute(input: CourseRef): Promise<Result<true, UseCaseError>> {
    const found = await findCourse(this.deps, input);
    if (!found.ok) return found;
    const course = found.value;
    await this.deps.courses.delete(course.schoolId, course.id);
    await deletePictureFiles(this.deps.files, course, lessonsOf(course).flatMap(pictureFilesIn));
    return ok(true);
  }
}
