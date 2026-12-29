import {
  courseHelpPercent,
  courseProgress,
  ok,
  type Class,
  type ClassId,
  type Course,
  type CourseProgress,
  type Result,
  type StudentId,
} from '@thp/domain';
import type { ClassRepository, CourseAttemptRepository, StudentRepository } from '@thp/ports';
import type { UseCaseError } from '../errors.ts';
import { byName } from '../students/roster-order.ts';
import { findCourse, type CourseDeps, type CourseRef } from './courses.ts';

export interface CourseStudentRow {
  readonly studentId: StudentId;
  readonly firstName: string;
  readonly lastName: string;
  readonly progress: CourseProgress;
  /**
   * Their questions so far average under 60%. A reason to look, from the course alone; it is
   * never kept and never shown to anyone else.
   */
  readonly mayNeedHelp: boolean;
}

export interface CourseProgressView {
  readonly course: Course;
  /** The classes it is shared with. */
  readonly classes: readonly Class[];
  /** The class shown; null when it is shared with none. */
  readonly cls: Class | null;
  readonly students: readonly CourseStudentRow[];
}

/** How each student of a class is getting on with a course, for the teacher who made it. */
export class GetCourseProgress {
  constructor(
    private readonly deps: CourseDeps & {
      readonly courseAttempts: CourseAttemptRepository;
      readonly classes: ClassRepository;
      readonly students: StudentRepository;
    },
  ) {}

  async execute(
    input: CourseRef & { readonly classId?: ClassId | null },
  ): Promise<Result<CourseProgressView, UseCaseError>> {
    const found = await findCourse(this.deps, input);
    if (!found.ok) return found;
    const course = found.value;
    const { actor } = input;
    const classes = (await this.deps.classes.listByTeacher(actor.schoolId, actor.id)).filter(
      (cls) => course.classIds.includes(cls.id),
    );
    const cls = classes.find((one) => one.id === input.classId) ?? classes[0] ?? null;
    if (cls === null) return ok({ course, classes, cls, students: [] });
    const [roster, attempts] = await Promise.all([
      this.deps.students.listByClass(actor.schoolId, cls.id),
      this.deps.courseAttempts.listByCourse(actor.schoolId, course.id),
    ]);
    return ok({
      course,
      classes,
      cls,
      students: [...roster].sort(byName).map((student) => {
        const progress = courseProgress(
          course,
          attempts.filter((attempt) => attempt.studentId === student.id),
        );
        return {
          studentId: student.id,
          firstName: student.firstName,
          lastName: student.lastName,
          progress,
          mayNeedHelp: progress.average !== null && progress.average < courseHelpPercent,
        };
      }),
    });
  }
}
