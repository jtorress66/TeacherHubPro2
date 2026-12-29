import { describe, expect, it } from 'vitest';
import {
  editOutline,
  emptyLesson,
  findLesson,
  lessonsOf,
  type ClassId,
  type CourseId,
  type CourseLessonId,
  type CourseUnitId,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type {
  CourseAiLedger,
  CourseAttemptRepository,
  CourseRepository,
  PictureMaker,
  PictureMakerError,
} from '@thp/ports';
import { aCourse as anyCourse, aCourseAttempt as anyAttempt, aCourseLesson } from '../fixtures.ts';

const school = 'school-a' as SchoolId;
const other = 'school-b' as SchoolId;
const teacher = 'teacher-1' as UserId;
const lessonA = 'lesson-a' as CourseLessonId;

const aCourse = (overrides: Parameters<typeof anyCourse>[0] = {}) =>
  anyCourse({ schoolId: school, teacherId: teacher, ...overrides });
const aCourseAttempt = (overrides: Parameters<typeof anyAttempt>[0] = {}) =>
  anyAttempt({ schoolId: school, ...overrides });

/** Shared suite for courses. Fixtures use teacher-1, class-1, class-2 and student-1. */
export function courseRepositoryContract(
  name: string,
  make: () => { readonly courses: CourseRepository; readonly attempts: CourseAttemptRepository },
): void {
  describe(`${name} (CourseRepository)`, () => {
    it('saves a whole course and finds it only in its own school', async () => {
      const { courses } = make();
      const course = aCourse();
      await courses.save(course);
      expect(await courses.findById(school, course.id)).toEqual(course);
      expect(await courses.findById(other, course.id)).toBeNull();
    });

    it('changes the outline without touching what is written in a lesson', async () => {
      const { courses } = make();
      const course = aCourse();
      await courses.save(course);
      // The AI finishes a lesson while the teacher, on an older page, changes the outline.
      const written = aCourseLesson({ id: lessonA, title: 'Written meanwhile', ready: false });
      await courses.saveLesson(school, course.id, written);
      const added = editOutline(
        { ...course, title: 'New name' },
        {
          kind: 'add_lesson',
          unitId: 'unit-1' as CourseUnitId,
          id: 'lesson-new' as CourseLessonId,
          title: 'One more',
        },
        course.updatedAt,
      );
      if (!added.ok) throw new Error('bad change');
      await courses.save(added.value);
      const found = await courses.findById(school, course.id);
      expect(found?.title).toBe('New name');
      expect(found && findLesson(found, lessonA)).toEqual(written);
      expect(found && lessonsOf(found).at(-1)).toEqual(
        emptyLesson('lesson-new' as CourseLessonId, { title: 'One more' }),
      );
    });

    it('deletes a lesson taken off the outline, with what students did in it', async () => {
      const { courses, attempts } = make();
      const course = aCourse();
      await courses.save(course);
      await attempts.save(aCourseAttempt());
      await courses.save({ ...course, units: [] });
      expect((await courses.findById(school, course.id))?.units).toEqual([]);
      // Saving a lesson deleted meanwhile brings nothing back.
      await courses.saveLesson(school, course.id, aCourseLesson({ id: lessonA }));
      expect((await courses.findById(school, course.id))?.units).toEqual([]);
    });

    it('lists a teacher’s courses with how much of each is ready, last changed first', async () => {
      const { courses } = make();
      await courses.save(aCourse());
      await courses.save(
        aCourse({
          id: 'course-2' as CourseId,
          title: 'Newer',
          units: [],
          classIds: [],
          updatedAt: new Date('2027-01-09T12:00:00Z'),
        }),
      );
      expect(await courses.listByTeacher(school, teacher)).toMatchObject([
        { id: 'course-2', lessons: 0, ready: 0, classIds: [] },
        { id: 'course-1', lessons: 1, ready: 1, classIds: ['class-1'] },
      ]);
      expect(await courses.listByTeacher(other, teacher)).toEqual([]);
      expect(await courses.listByTeacher(school, 'nobody' as UserId)).toEqual([]);
    });

    it('lists the courses of a class and what they teach, following each change', async () => {
      const { courses } = make();
      const course = aCourse();
      await courses.save(course);
      expect(await courses.listByClass(school, 'class-1' as ClassId)).toEqual([course]);
      expect(await courses.standardsByClass(school, 'class-1' as ClassId)).toEqual([
        { standards: ['3.NF.A.1'] },
      ]);
      expect(await courses.listByClass(other, 'class-1' as ClassId)).toEqual([]);
      expect(await courses.standardsByClass(other, 'class-1' as ClassId)).toEqual([]);
      await courses.save({ ...course, classIds: ['class-2' as ClassId] });
      expect(await courses.listByClass(school, 'class-1' as ClassId)).toEqual([]);
      expect(await courses.listByClass(school, 'class-2' as ClassId)).toHaveLength(1);
    });

    it('finds titles within the school, and deletes a course', async () => {
      const { courses } = make();
      const course = aCourse();
      await courses.save(course);
      const titles = [{ id: course.id, title: course.title }];
      expect(await courses.findTitles(school, [course.id, 'gone' as CourseId])).toEqual(titles);
      expect(await courses.findTitles(other, [course.id])).toEqual([]);
      expect(await courses.findTitles(school, [])).toEqual([]);
      await courses.delete(other, course.id);
      expect(await courses.findById(school, course.id)).not.toBeNull();
      await courses.delete(school, course.id);
      expect(await courses.findById(school, course.id)).toBeNull();
    });
  });

  describe(`${name} (CourseAttemptRepository)`, () => {
    it('keeps every attempt, oldest first, within the school', async () => {
      const { courses, attempts } = make();
      await courses.save(aCourse());
      const first = aCourseAttempt();
      const second = aCourseAttempt({
        id: 'attempt-2' as typeof first.id,
        answers: [1, null],
        score: 0,
        at: new Date('2027-01-08T12:00:00Z'),
      });
      await attempts.save(second);
      await attempts.save(first);
      expect(await attempts.listByCourse(school, 'course-1' as CourseId)).toEqual([first, second]);
      expect(await attempts.listByStudent(school, 'student-1' as StudentId)).toEqual([
        first,
        second,
      ]);
      expect(await attempts.listByCourse(other, 'course-1' as CourseId)).toEqual([]);
      expect(await attempts.listByStudent(other, 'student-1' as StudentId)).toEqual([]);
    });
  });
}

/** Shared suite for the monthly limits on AI work in courses. */
export function courseAiLedgerContract(name: string, make: () => CourseAiLedger): void {
  describe(`${name} (CourseAiLedger)`, () => {
    const month = new Date('2027-01-01T00:00:00Z');
    const use = (id: string, overrides: { at?: Date; kind?: 'picture' | 'sources' } = {}) => ({
      id,
      schoolId: school,
      teacherId: teacher,
      kind: 'picture' as const,
      at: new Date('2027-01-05T12:00:00Z'),
      since: month,
      max: 2,
      ...overrides,
    });

    it('stops at the limit, for each kind of work and each month apart', async () => {
      const ledger = make();
      expect(await ledger.reserve(use('old', { at: new Date('2026-12-31T12:00:00Z') }))).toBe(true);
      expect(await ledger.reserve(use('one'))).toBe(true);
      expect(await ledger.reserve(use('two'))).toBe(true);
      expect(await ledger.reserve(use('three'))).toBe(false);
      expect(await ledger.reserve(use('page', { kind: 'sources' }))).toBe(true);
      expect(await ledger.countSince(teacher, 'picture', month)).toBe(2);
      expect(await ledger.countSince('teacher-2' as UserId, 'picture', month)).toBe(0);
    });

    it('never gives the last one twice', async () => {
      const ledger = make();
      const got = await Promise.all(['a', 'b', 'c', 'd'].map((id) => ledger.reserve(use(id))));
      expect(got.filter(Boolean)).toHaveLength(2);
    });

    it('gives a use back when its work failed', async () => {
      const ledger = make();
      await ledger.reserve(use('one'));
      await ledger.release('one');
      expect(await ledger.countSince(teacher, 'picture', month)).toBe(0);
    });
  });
}

export function pictureMakerContract(
  name: string,
  setup: {
    readonly working: () => PictureMaker;
    readonly failing: (code: PictureMakerError['code']) => PictureMaker;
  },
): void {
  describe(`${name} (PictureMaker contract)`, () => {
    it('returns a picture and says what kind of file it is', async () => {
      const drawn = await setup.working().draw({ scene: 'A rainforest in the morning' });
      expect(drawn.ok && drawn.value.bytes.length).toBeGreaterThan(0);
      expect(drawn.ok && drawn.value.contentType).toMatch(/^image\//u);
    });

    it.each(['refused', 'rate_limited', 'unavailable', 'invalid_request'] as const)(
      'maps a %s failure to a typed error',
      async (code) => {
        expect(await setup.failing(code).draw({ scene: 'x' })).toEqual({
          ok: false,
          error: { code },
        });
      },
    );
  });
}
