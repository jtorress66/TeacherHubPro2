import {
  courseSummary,
  err,
  findLesson,
  lessonsOf,
  ok,
  withLesson,
  type ClassId,
  type Course,
  type CourseAttempt,
  type CourseId,
  type CourseLesson,
  type CourseOutlineDraft,
  type LessonWriting,
  type Result,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type {
  CourseAiKind,
  CourseAiLedger,
  CourseAttemptRepository,
  CourseLessonRequest,
  CourseLessonWriter,
  CourseOutlineWriter,
  CourseRepository,
  DraftError,
  DrawnPicture,
  PictureMaker,
  PictureMakerError,
} from '@thp/ports';
import { someLessonWriting } from '../fixtures.ts';

export class InMemoryCourseRepository implements CourseRepository {
  private readonly rows = new Map<CourseId, Course>();

  findById(schoolId: SchoolId, id: CourseId) {
    const course = this.rows.get(id);
    return Promise.resolve(course?.schoolId === schoolId ? course : null);
  }

  save(course: Course) {
    const stored = this.rows.get(course.id);
    // As in the database: a lesson it already has stays as it is stored.
    const merged =
      stored === undefined
        ? course
        : lessonsOf(course).reduce((next, lesson) => {
            const kept = findLesson(stored, lesson.id);
            return kept === null ? next : withLesson(next, kept);
          }, course);
    this.rows.set(course.id, { ...merged, classIds: [...course.classIds].sort() });
    return Promise.resolve();
  }

  async saveLesson(schoolId: SchoolId, courseId: CourseId, lesson: CourseLesson) {
    const course = await this.findById(schoolId, courseId);
    if (course !== null) this.rows.set(courseId, withLesson(course, lesson));
  }

  async delete(schoolId: SchoolId, id: CourseId) {
    if ((await this.findById(schoolId, id)) !== null) this.rows.delete(id);
  }

  listByTeacher(schoolId: SchoolId, teacherId: UserId) {
    return Promise.resolve(
      [...this.rows.values()]
        .filter((course) => course.schoolId === schoolId && course.teacherId === teacherId)
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
        .map(courseSummary),
    );
  }

  listByClass(schoolId: SchoolId, classId: ClassId) {
    return Promise.resolve(
      [...this.rows.values()]
        .filter((course) => course.schoolId === schoolId && course.classIds.includes(classId))
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()),
    );
  }

  async standardsByClass(schoolId: SchoolId, classId: ClassId) {
    const courses = await this.listByClass(schoolId, classId);
    return courses.map((course) => ({
      standards: [...new Set(lessonsOf(course).flatMap((lesson) => lesson.standards))],
    }));
  }

  findTitles(schoolId: SchoolId, ids: readonly CourseId[]) {
    return Promise.resolve(
      [...this.rows.values()]
        .filter((course) => course.schoolId === schoolId && ids.includes(course.id))
        .map(({ id, title }) => ({ id, title })),
    );
  }
}

export class InMemoryCourseAttemptRepository implements CourseAttemptRepository {
  private readonly rows: CourseAttempt[] = [];

  save(attempt: CourseAttempt) {
    this.rows.push(attempt);
    return Promise.resolve();
  }

  private listed(isIt: (attempt: CourseAttempt) => boolean) {
    return Promise.resolve(this.rows.filter(isIt).sort((a, b) => a.at.getTime() - b.at.getTime()));
  }

  listByCourse(schoolId: SchoolId, courseId: CourseId) {
    return this.listed((a) => a.schoolId === schoolId && a.courseId === courseId);
  }

  listByStudent(schoolId: SchoolId, studentId: StudentId) {
    return this.listed((a) => a.schoolId === schoolId && a.studentId === studentId);
  }
}

export class InMemoryCourseAiLedger implements CourseAiLedger {
  private readonly uses = new Map<
    string,
    { readonly teacherId: UserId; readonly kind: CourseAiKind; readonly at: Date }
  >();

  private count(teacherId: UserId, kind: CourseAiKind, since: Date): number {
    return [...this.uses.values()].filter(
      (use) => use.teacherId === teacherId && use.kind === kind && use.at >= since,
    ).length;
  }

  // Counts and adds in one step, so two requests at once never both take the last one.
  reserve(use: Parameters<CourseAiLedger['reserve']>[0]) {
    if (this.count(use.teacherId, use.kind, use.since) >= use.max) return Promise.resolve(false);
    this.uses.set(use.id, { teacherId: use.teacherId, kind: use.kind, at: use.at });
    return Promise.resolve(true);
  }

  release(id: string) {
    this.uses.delete(id);
    return Promise.resolve();
  }

  countSince(teacherId: UserId, kind: CourseAiKind, since: Date) {
    return Promise.resolve(this.count(teacherId, kind, since));
  }
}

/** Suggests an outline of the size asked for (or fails), recording each request. */
export class FakeCourseOutlineWriter implements CourseOutlineWriter {
  readonly requests: Parameters<CourseOutlineWriter['write']>[0][] = [];

  constructor(private readonly failure: DraftError['code'] | null = null) {}

  write(
    request: Parameters<CourseOutlineWriter['write']>[0],
  ): Promise<Result<CourseOutlineDraft, DraftError>> {
    this.requests.push(request);
    if (this.failure !== null) return Promise.resolve(err({ code: this.failure }));
    const code = request.book.lists[request.standardsList]?.codesFor(
      request.subject,
      request.grade,
      request.standardsCourse,
    )[0]?.code;
    return Promise.resolve(
      ok({
        description: `About ${request.title}.`,
        units: Array.from({ length: request.units }, (_, u) => ({
          title: `Unit ${String(u + 1)}`,
          lessons: Array.from({ length: request.lessonsPerUnit }, (_l, l) => ({
            title: `Lesson ${String(u + 1)}.${String(l + 1)}`,
            objective: 'Know it',
            minutes: 30,
            standards: code === undefined ? [] : [code],
          })),
        })),
      }),
    );
  }
}

/** Writes the same lesson each time (or fails), recording each request. */
export class FakeCourseLessonWriter implements CourseLessonWriter {
  readonly requests: CourseLessonRequest[] = [];
  private readonly outcome: Result<LessonWriting, DraftError>;

  constructor(outcome: LessonWriting | DraftError['code'] = someLessonWriting()) {
    this.outcome = typeof outcome === 'string' ? err({ code: outcome }) : ok(outcome);
  }

  write(request: CourseLessonRequest): Promise<Result<LessonWriting, DraftError>> {
    this.requests.push(request);
    return Promise.resolve(this.outcome);
  }
}

/** The start of a PNG file, enough to tell its type. */
const smallPicture = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);

/** Draws the same small picture for any scene (or fails), recording each scene. */
export class FakePictureMaker implements PictureMaker {
  readonly scenes: string[] = [];

  constructor(private readonly failure: PictureMakerError['code'] | null = null) {}

  draw({ scene }: { readonly scene: string }): Promise<Result<DrawnPicture, PictureMakerError>> {
    this.scenes.push(scene);
    return Promise.resolve(
      this.failure === null
        ? ok({ bytes: smallPicture, contentType: 'image/png' as const })
        : err({ code: this.failure }),
    );
  }
}
