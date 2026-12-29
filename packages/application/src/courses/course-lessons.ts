import {
  addOwnSource,
  editLesson,
  invalid,
  lessonsOf,
  ok,
  pictureFilesIn,
  removeSource,
  setReady,
  workNow,
  type AiWork,
  type Course,
  type CourseLesson,
  type LessonContent,
  type Result,
  type StandardsBook,
} from '@thp/domain';
import type {
  AssignmentRepository,
  ClassRepository,
  Clock,
  FileStore,
  GameRepository,
  PresentationRepository,
} from '@thp/ports';
import type { UseCaseError } from '../errors.ts';
import { recordApproval, type ApprovalLogDeps } from '../security/approvals.ts';
import { schoolBook, type SchoolBookDeps } from '../standards/school-book.ts';
import { deletePictureFiles } from './course-pictures.ts';
import {
  findCourseLesson,
  loadMaterials,
  type CourseDeps,
  type CourseLessonRef,
  type CourseMaterial,
} from './courses.ts';
import { courseAiLeft, type CourseAiLeft, type CourseAiLeftDeps } from './course-ai-limits.ts';

interface MaterialDeps {
  readonly classes: ClassRepository;
  readonly presentations: Pick<PresentationRepository, 'listByTeacher'>;
  readonly assignments: Pick<AssignmentRepository, 'listByClass'>;
  readonly games: Pick<GameRepository, 'listByTeacher'>;
}

export interface CourseLessonView {
  readonly course: Course;
  readonly unitTitle: string;
  readonly lesson: CourseLesson;
  /** The AI is writing it now, or could not. */
  readonly writing: AiWork;
  readonly searching: AiWork;
  /** What the teacher made that the lesson can open. */
  readonly materials: readonly CourseMaterial[];
  /** The lessons before and after it in the course. */
  readonly previous: CourseLesson | null;
  readonly next: CourseLesson | null;
  readonly left: CourseAiLeft;
  readonly book: StandardsBook;
}

/** A lesson as its teacher opens it, to write, check and mark ready. */
export class GetCourseLesson {
  constructor(
    private readonly deps: CourseDeps & SchoolBookDeps & MaterialDeps & CourseAiLeftDeps,
  ) {}

  async execute(input: CourseLessonRef): Promise<Result<CourseLessonView, UseCaseError>> {
    const found = await findCourseLesson(this.deps, input);
    if (!found.ok) return found;
    const { course, lesson } = found.value;
    const all = lessonsOf(course);
    const at = all.indexOf(lesson);
    const now = this.deps.clock.now();
    const [materials, left, book] = await Promise.all([
      loadMaterials(this.deps, input.actor),
      courseAiLeft(this.deps, input.actor.id),
      schoolBook(this.deps, course.schoolId),
    ]);
    return ok({
      course,
      unitTitle: course.units.find((unit) => unit.lessons.includes(lesson))?.title ?? '',
      lesson,
      writing: workNow(lesson.writing, lesson.writingSince, now),
      searching: workNow(lesson.sources.search, lesson.sources.searchedAt, now),
      materials,
      previous: all[at - 1] ?? null,
      next: all[at + 1] ?? null,
      left,
      book,
    });
  }
}

/** Saves a lesson as the teacher edited it. Materials that are not theirs are left out. */
export class UpdateCourseLesson {
  constructor(
    private readonly deps: CourseDeps &
      MaterialDeps & { readonly clock: Clock; readonly files: FileStore },
  ) {}

  async execute(
    input: CourseLessonRef & { readonly content: LessonContent },
  ): Promise<Result<CourseLesson, UseCaseError>> {
    const found = await findCourseLesson(this.deps, input);
    if (!found.ok) return found;
    const { course, lesson } = found.value;
    // What the AI is writing would replace these changes a moment later.
    if (workNow(lesson.writing, lesson.writingSince, this.deps.clock.now()) === 'working') {
      return invalid('status', 'not_allowed');
    }
    const materials = await loadMaterials(this.deps, input.actor);
    const items = input.content.items.filter((item) =>
      materials.some((material) => material.kind === item.kind && material.id === item.id),
    );
    const edited = editLesson(lesson, { ...input.content, items });
    if (!edited.ok) return edited;
    await this.deps.courses.saveLesson(course.schoolId, course.id, edited.value);
    const kept = new Set(pictureFilesIn(edited.value));
    await deletePictureFiles(
      this.deps.files,
      course,
      pictureFilesIn(lesson).filter((file) => !kept.has(file)),
    );
    return edited;
  }
}

/**
 * The teacher says a lesson is ready for students, or takes it back. Saying the AI's writing is
 * ready is an approval, and is logged as one.
 */
export class SetCourseLessonReady {
  constructor(private readonly deps: CourseDeps & ApprovalLogDeps) {}

  async execute(
    input: CourseLessonRef & { readonly ready: boolean },
  ): Promise<Result<CourseLesson, UseCaseError>> {
    const found = await findCourseLesson(this.deps, input);
    if (!found.ok) return found;
    const { course, lesson } = found.value;
    if (
      input.ready &&
      workNow(lesson.writing, lesson.writingSince, this.deps.clock.now()) === 'working'
    ) {
      return invalid('status', 'not_allowed');
    }
    const changed = setReady(lesson, input.ready);
    if (!changed.ok) return changed;
    await this.deps.courses.saveLesson(course.schoolId, course.id, changed.value);
    if (input.ready && !lesson.ready && lesson.byAi) {
      await recordApproval(this.deps, {
        actor: input.actor,
        action: 'ai_course_lesson_approved',
        schoolId: course.schoolId,
        targetId: course.id,
        classId: null,
      });
    }
    return changed;
  }
}

/** Adds a book, page or website of the teacher's to a lesson's sources. */
export class AddCourseSource {
  constructor(private readonly deps: CourseDeps) {}

  async execute(
    input: CourseLessonRef & { readonly title: string; readonly url: string | null },
  ): Promise<Result<CourseLesson, UseCaseError>> {
    const found = await findCourseLesson(this.deps, input);
    if (!found.ok) return found;
    const { course, lesson } = found.value;
    const added = addOwnSource(lesson, input);
    if (!added.ok) return added;
    await this.deps.courses.saveLesson(course.schoolId, course.id, added.value);
    return added;
  }
}

export class RemoveCourseSource {
  constructor(private readonly deps: CourseDeps) {}

  async execute(
    input: CourseLessonRef & { readonly source: Parameters<typeof removeSource>[1] },
  ): Promise<Result<CourseLesson, UseCaseError>> {
    const found = await findCourseLesson(this.deps, input);
    if (!found.ok) return found;
    const { course, lesson } = found.value;
    const changed = removeSource(lesson, input.source);
    await this.deps.courses.saveLesson(course.schoolId, course.id, changed);
    return ok(changed);
  }
}
