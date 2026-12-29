import {
  coursePictureKey,
  courseProgress,
  findLesson,
  isShown,
  ok,
  pictureFilesIn,
  scoreCourseChecks,
  type AssignmentId,
  type Course,
  type CourseAttemptId,
  type CourseCheckScore,
  type CourseId,
  type CourseLesson,
  type CourseLessonId,
  type CoursePicture,
  type CourseProgress,
  type GameId,
  type LessonPart,
  type Language,
  type Presentation,
  type PresentationId,
  type Result,
  type Slide,
} from '@thp/domain';
import type {
  CourseAttemptRepository,
  CourseRepository,
  FileStore,
  GameRepository,
  IdGenerator,
  PresentationRepository,
  StoredFile,
} from '@thp/ports';
import {
  isReady,
  openLink,
  type Holder,
  type LinkDeps,
  type PortalDeps,
  type StudentAssignmentStatus,
} from '../assignments/student-portal.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { slideForPlayer } from '../lessons/lesson-view.ts';

// Courses from a student's own link: the ready lessons of the courses shared with their class. No
// right answers, no notes for the teacher, and nothing about another student.

export interface StudentCourseDeps extends LinkDeps {
  readonly courses: CourseRepository;
  readonly courseAttempts: CourseAttemptRepository;
}

interface CourseKey {
  readonly token: string;
  readonly courseId: CourseId;
}

interface LessonKey extends CourseKey {
  readonly lessonId: CourseLessonId;
}

/** A course shared with the student's class, with their own progress. */
async function openCourse(
  deps: StudentCourseDeps,
  { token, courseId }: CourseKey,
): Promise<
  Result<
    { readonly holder: Holder; readonly course: Course; readonly progress: CourseProgress },
    UseCaseError
  >
> {
  const holder = await openLink(deps, token);
  if (!holder.ok) return holder;
  const { student } = holder.value;
  const course = await deps.courses.findById(student.schoolId, courseId);
  if (!course?.classIds.includes(student.classId)) return fail('not_found');
  const attempts = (await deps.courseAttempts.listByStudent(student.schoolId, student.id)).filter(
    (attempt) => attempt.courseId === course.id,
  );
  return ok({ holder: holder.value, course, progress: courseProgress(course, attempts) });
}

/** A lesson the student may open now: ready, and not waiting for one before it. */
async function openLesson(deps: StudentCourseDeps, key: LessonKey) {
  const opened = await openCourse(deps, key);
  if (!opened.ok) return opened;
  const at = opened.value.progress.lessons.findIndex(({ lesson }) => lesson.id === key.lessonId);
  const step = opened.value.progress.lessons[at];
  if (step === undefined || step.locked) return fail('not_found');
  return ok({ ...opened.value, step, at });
}

export interface StudentCourseSummary {
  readonly id: CourseId;
  readonly title: string;
  readonly description: string | null;
  readonly language: Language;
  readonly done: number;
  readonly total: number;
  /** Where to go on; null when every lesson is finished. */
  readonly next: { readonly id: CourseLessonId; readonly title: string } | null;
}

const summaryOf = (course: Course, progress: CourseProgress): StudentCourseSummary => ({
  id: course.id,
  title: course.title,
  description: course.description,
  language: course.language,
  done: progress.done,
  total: progress.total,
  next: progress.next === null ? null : { id: progress.next.id, title: progress.next.title },
});

/** The courses on the student's page; one with no ready lesson yet is not shown. */
export class ListStudentCourses {
  constructor(private readonly deps: StudentCourseDeps) {}

  async execute(input: {
    readonly token: string;
  }): Promise<Result<readonly StudentCourseSummary[], UseCaseError>> {
    const holder = await openLink(this.deps, input.token);
    if (!holder.ok) return holder;
    const { schoolId, classId, id } = holder.value.student;
    const courses = await this.deps.courses.listByClass(schoolId, classId);
    if (courses.length === 0) return ok([]);
    const attempts = await this.deps.courseAttempts.listByStudent(schoolId, id);
    return ok(
      courses
        .map((course) =>
          summaryOf(
            course,
            courseProgress(
              course,
              attempts.filter((attempt) => attempt.courseId === course.id),
            ),
          ),
        )
        .filter((course) => course.total > 0),
    );
  }
}

export interface StudentCourseView extends StudentCourseSummary {
  readonly inOrder: boolean;
  readonly units: readonly {
    readonly title: string;
    readonly lessons: readonly {
      readonly id: CourseLessonId;
      readonly title: string;
      readonly minutes: number;
      readonly done: boolean;
      readonly best: number | null;
      readonly locked: boolean;
    }[];
  }[];
}

/** A course's units and ready lessons, with what the student finished. */
export class OpenStudentCourse {
  constructor(private readonly deps: StudentCourseDeps) {}

  async execute(input: CourseKey): Promise<Result<StudentCourseView, UseCaseError>> {
    const opened = await openCourse(this.deps, input);
    if (!opened.ok) return opened;
    const { course, progress } = opened.value;
    if (progress.total === 0) return fail('not_found');
    const steps = new Map(progress.lessons.map((step) => [step.lesson.id, step]));
    return ok({
      ...summaryOf(course, progress),
      inOrder: course.inOrder,
      units: course.units
        .map((unit) => ({
          title: unit.title,
          lessons: unit.lessons.flatMap((lesson) => {
            const step = steps.get(lesson.id);
            if (step === undefined) return [];
            const { done, best, locked } = step;
            return [
              { id: lesson.id, title: lesson.title, minutes: lesson.minutes, done, best, locked },
            ];
          }),
        }))
        .filter((unit) => unit.lessons.length > 0),
    });
  }
}

/** A material as the student opens it; one they cannot open is not listed. */
export type StudentCourseItem =
  | { readonly kind: 'presentation'; readonly id: PresentationId; readonly title: string }
  | {
      readonly kind: 'assignment';
      readonly id: AssignmentId;
      readonly title: string;
      readonly status: StudentAssignmentStatus;
    }
  | { readonly kind: 'game'; readonly id: GameId; readonly title: string };

/** A question as the student sees it: no answer. */
export interface StudentCourseCheck {
  readonly prompt: string;
  readonly options: readonly string[];
  readonly picture: CoursePicture | null;
}

/** A lesson as students see it; the teacher's preview shows the same. */
export interface LearnerCourseLesson {
  readonly title: string;
  readonly objective: string | null;
  readonly minutes: number;
  readonly parts: readonly LessonPart[];
  readonly checks: readonly StudentCourseCheck[];
  readonly sources: readonly { readonly title: string; readonly url: string | null }[];
}

export const learnerCourseLesson = (lesson: CourseLesson): LearnerCourseLesson => ({
  title: lesson.title,
  objective: lesson.objective,
  minutes: lesson.minutes,
  parts: lesson.parts.filter((part) => part.kind === 'text' || isShown(part.picture)),
  checks: lesson.checks.map(({ prompt, options, picture }) => ({
    prompt,
    options,
    picture: picture !== null && isShown(picture) ? picture : null,
  })),
  sources: [
    ...lesson.sources.found.map(({ title, url }) => ({ title, url })),
    ...lesson.sources.own,
  ],
});

export interface StudentCourseLessonView {
  readonly courseId: CourseId;
  readonly courseTitle: string;
  readonly language: Language;
  readonly lessonId: CourseLessonId;
  readonly number: number;
  readonly total: number;
  readonly lesson: LearnerCourseLesson;
  readonly items: readonly StudentCourseItem[];
  readonly done: boolean;
  readonly best: number | null;
  /** The next lesson, when it is open already. */
  readonly next: { readonly id: CourseLessonId; readonly title: string } | null;
}

interface LessonDeps extends StudentCourseDeps, PortalDeps {
  readonly presentations: Pick<PresentationRepository, 'findById'>;
  readonly games: Pick<GameRepository, 'findById'>;
}

/** One lesson to read and do. */
export class OpenStudentCourseLesson {
  constructor(private readonly deps: LessonDeps) {}

  async execute(input: LessonKey): Promise<Result<StudentCourseLessonView, UseCaseError>> {
    const opened = await openLesson(this.deps, input);
    if (!opened.ok) return opened;
    const { holder, course, progress, step, at } = opened.value;
    const after = progress.lessons[at + 1];
    const items = await Promise.all(
      step.lesson.items.map((item) => this.item(holder, course, item)),
    );
    return ok({
      courseId: course.id,
      courseTitle: course.title,
      language: course.language,
      lessonId: step.lesson.id,
      number: at + 1,
      total: progress.total,
      lesson: learnerCourseLesson(step.lesson),
      items: items.flatMap((item) => item ?? []),
      done: step.done,
      best: step.best,
      next:
        after === undefined || after.locked
          ? null
          : { id: after.lesson.id, title: after.lesson.title },
    });
  }

  private async item(
    { student }: Holder,
    course: Course,
    item: CourseLesson['items'][number],
  ): Promise<StudentCourseItem | null> {
    const { schoolId, classId } = student;
    if (item.kind === 'presentation') {
      const deck = await this.deps.presentations.findById(schoolId, item.id);
      return deck?.teacherId === course.teacherId
        ? { kind: 'presentation', id: deck.id, title: deck.name }
        : null;
    }
    if (item.kind === 'game') {
      const game = await this.deps.games.findById(schoolId, item.id);
      return game?.classId === classId ? { kind: 'game', id: game.id, title: game.title } : null;
    }
    const assignment = await this.deps.assignments.findById(schoolId, item.id);
    if (assignment?.classId !== classId || !(await isReady(this.deps, assignment))) return null;
    const submission = await this.deps.submissions.findFor(schoolId, student.id, assignment.id);
    return {
      kind: 'assignment',
      id: assignment.id,
      title: assignment.title,
      status:
        submission === null ? 'todo' : submission.status === 'confirmed' ? 'graded' : 'submitted',
    };
  }
}

export interface FinishedLesson extends Pick<CourseCheckScore, 'score' | 'total' | 'corrections'> {
  readonly next: { readonly id: CourseLessonId; readonly title: string } | null;
  /** The student has now finished every lesson. */
  readonly courseDone: boolean;
}

/**
 * The student finishes a lesson: its questions are scored here, and only then are the right
 * answers shown. Practice only; every try is kept and the best one counts.
 */
export class FinishCourseLesson {
  constructor(private readonly deps: StudentCourseDeps & { readonly ids: IdGenerator }) {}

  async execute(
    input: LessonKey & { readonly answers: readonly unknown[] },
  ): Promise<Result<FinishedLesson, UseCaseError>> {
    const opened = await openLesson(this.deps, input);
    if (!opened.ok) return opened;
    const { holder, course, step } = opened.value;
    const scored = scoreCourseChecks(step.lesson.checks, input.answers);
    await this.deps.courseAttempts.save({
      id: this.deps.ids.next() as CourseAttemptId,
      schoolId: course.schoolId,
      courseId: course.id,
      lessonId: step.lesson.id,
      studentId: holder.student.id,
      answers: scored.answers,
      score: scored.score,
      total: scored.total,
      at: this.deps.clock.now(),
    });
    const after = await openCourse(this.deps, input);
    const next = after.ok ? after.value.progress.next : null;
    return ok({
      score: scored.score,
      total: scored.total,
      corrections: scored.corrections,
      next: next === null ? null : { id: next.id, title: next.title },
      courseDone: after.ok && after.value.progress.done === after.value.progress.total,
    });
  }
}

/** A picture of a lesson the student may open. */
export class GetStudentCoursePicture {
  constructor(private readonly deps: StudentCourseDeps & { readonly files: FileStore }) {}

  async execute(
    input: CourseKey & { readonly fileId: string },
  ): Promise<Result<StoredFile, UseCaseError>> {
    const opened = await openCourse(this.deps, input);
    if (!opened.ok) return opened;
    const { course, progress } = opened.value;
    const isTheirs = progress.lessons.some(
      ({ lesson, locked }) => !locked && pictureFilesIn(lesson).includes(input.fileId),
    );
    if (!isTheirs) return fail('not_found');
    const file = await this.deps.files.get(
      coursePictureKey(course.schoolId, course.teacherId, input.fileId),
    );
    return file.ok ? ok(file.value) : fail('not_found');
  }
}

export interface StudentSlides {
  readonly title: string;
  readonly theme: Presentation['theme'];
  readonly language: Presentation['language'];
  readonly slides: readonly Slide[];
}

/** The slides of a presentation a lesson opens, without the right answers of its activities. */
export class OpenStudentCourseSlides {
  constructor(
    private readonly deps: StudentCourseDeps & {
      readonly presentations: Pick<PresentationRepository, 'findById'>;
    },
  ) {}

  async execute(
    input: LessonKey & { readonly presentationId: PresentationId },
  ): Promise<Result<StudentSlides, UseCaseError>> {
    const opened = await openLesson(this.deps, input);
    if (!opened.ok) return opened;
    const { course } = opened.value;
    const lesson = findLesson(course, input.lessonId);
    const isIn = lesson?.items.some(
      (item) => item.kind === 'presentation' && item.id === input.presentationId,
    );
    if (isIn !== true) return fail('not_found');
    const deck = await this.deps.presentations.findById(course.schoolId, input.presentationId);
    if (deck?.teacherId !== course.teacherId) return fail('not_found');
    return ok({
      title: deck.name,
      theme: deck.theme,
      language: deck.language,
      slides: deck.slides.map(slideForPlayer),
    });
  }
}
