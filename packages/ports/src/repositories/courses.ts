import type {
  ClassId,
  Course,
  CourseAttempt,
  CourseId,
  CourseLesson,
  CourseSummary,
  SchoolId,
  StudentId,
  UserId,
} from '@thp/domain';

/** Teachers' courses. Every read and write is within one school. */
export interface CourseRepository {
  findById(schoolId: SchoolId, id: CourseId): Promise<Course | null>;
  /**
   * Saves the course, its outline and its classes. A lesson it already has is left exactly as it
   * is stored (only `saveLesson` changes one), so an outline change never undoes what a teacher
   * or the AI just wrote; new lessons are added and lessons no longer in the outline are deleted.
   */
  save(course: Course): Promise<void>;
  /** Saves one lesson the course already has; nothing happens when it was deleted meanwhile. */
  saveLesson(schoolId: SchoolId, courseId: CourseId, lesson: CourseLesson): Promise<void>;
  /** Deletes a course with its lessons and what students did in it. */
  delete(schoolId: SchoolId, id: CourseId): Promise<void>;
  /** The teacher's courses, last changed first. */
  listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly CourseSummary[]>;
  /** The courses shared with a class, oldest first. */
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly Course[]>;
  /** The standards each course shared with a class teaches. */
  standardsByClass(
    schoolId: SchoolId,
    classId: ClassId,
  ): Promise<readonly { readonly standards: readonly string[] }[]>;
  /** The titles of some courses, for the approvals log. */
  findTitles(
    schoolId: SchoolId,
    ids: readonly CourseId[],
  ): Promise<readonly { readonly id: CourseId; readonly title: string }[]>;
}

/** What students finished in courses. */
export interface CourseAttemptRepository {
  save(attempt: CourseAttempt): Promise<void>;
  /** Every attempt in a course, oldest first. */
  listByCourse(schoolId: SchoolId, courseId: CourseId): Promise<readonly CourseAttempt[]>;
  /** One student's attempts in every course, oldest first. */
  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly CourseAttempt[]>;
}

/** AI work in courses with a monthly limit for each teacher. */
export type CourseAiKind = 'picture' | 'sources';

export interface CourseAiLedger {
  /**
   * Counts one more use, unless the teacher already has `max` of them since `since`. Two requests
   * at once never both take the last one.
   */
  reserve(use: {
    readonly id: string;
    readonly schoolId: SchoolId;
    readonly teacherId: UserId;
    readonly kind: CourseAiKind;
    readonly at: Date;
    readonly since: Date;
    readonly max: number;
  }): Promise<boolean>;
  /** Gives a use back when its work failed. */
  release(id: string): Promise<void>;
  countSince(teacherId: UserId, kind: CourseAiKind, since: Date): Promise<number>;
}
