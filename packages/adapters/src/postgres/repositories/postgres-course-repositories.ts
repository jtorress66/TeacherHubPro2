import { sql, type Kysely, type Selectable } from 'kysely';
import {
  lessonsOf,
  type ClassId,
  type Course,
  type CourseAttempt,
  type CourseId,
  type CourseLesson,
  type CourseSummary,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type {
  CourseAiKind,
  CourseAiLedger,
  CourseAttemptRepository,
  CourseRepository,
} from '@thp/ports';
import {
  courseAttemptMapper,
  courseFromRows,
  courseToRow,
  lessonFromRow,
  lessonToRow,
  storedUnits,
} from '../mappers/course-mappers.ts';
import { readJson } from '../mappers/columns.ts';
import type { CoursesTable, Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresCourseRepository implements CourseRepository {
  constructor(private readonly db: Kysely<Database>) {}

  /** The courses of these rows, each with its lessons and classes. */
  private async whole(rows: readonly Selectable<CoursesTable>[]): Promise<Course[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);
    const [lessons, classes] = await Promise.all([
      this.db.selectFrom('course_lessons').selectAll().where('course_id', 'in', ids).execute(),
      this.classesOf(ids),
    ]);
    return rows.map((row) =>
      courseFromRows(
        row,
        lessons.filter((lesson) => lesson.course_id === row.id).map(lessonFromRow),
        classes.get(row.id) ?? [],
      ),
    );
  }

  private async classesOf(ids: readonly string[]): Promise<ReadonlyMap<string, ClassId[]>> {
    const rows = await this.db
      .selectFrom('course_classes')
      .select(['course_id', 'class_id'])
      .where('course_id', 'in', ids)
      .orderBy('class_id')
      .execute();
    const found = new Map<string, ClassId[]>();
    for (const row of rows) {
      found.set(row.course_id, [...(found.get(row.course_id) ?? []), row.class_id as ClassId]);
    }
    return found;
  }

  async findById(schoolId: SchoolId, id: CourseId): Promise<Course | null> {
    const row = await this.db
      .selectFrom('courses')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : ((await this.whole([row]))[0] ?? null);
  }

  async save(course: Course): Promise<void> {
    const { schoolId, id } = course;
    const lessons = lessonsOf(course);
    await this.db.transaction().execute(async (trx) => {
      await upsert(trx, 'courses', courseToRow(course));
      await trx
        .deleteFrom('course_lessons')
        .where('course_id', '=', id)
        .$if(lessons.length > 0, (query) =>
          query.where(
            'id',
            'not in',
            lessons.map((lesson) => lesson.id),
          ),
        )
        .execute();
      if (lessons.length > 0) {
        await trx
          .insertInto('course_lessons')
          .values(lessons.map((lesson) => lessonToRow(schoolId, id, lesson)))
          .onConflict((conflict) => conflict.column('id').doNothing())
          .execute();
      }
      await trx.deleteFrom('course_classes').where('course_id', '=', id).execute();
      if (course.classIds.length > 0) {
        await trx
          .insertInto('course_classes')
          .values(
            course.classIds.map((classId) => ({
              course_id: id,
              class_id: classId,
              school_id: schoolId,
            })),
          )
          .execute();
      }
    });
  }

  async saveLesson(schoolId: SchoolId, courseId: CourseId, lesson: CourseLesson): Promise<void> {
    const { id, ...row } = lessonToRow(schoolId, courseId, lesson);
    await this.db
      .updateTable('course_lessons')
      .set(row)
      .where('school_id', '=', schoolId)
      .where('course_id', '=', courseId)
      .where('id', '=', id)
      .execute();
  }

  async delete(schoolId: SchoolId, id: CourseId): Promise<void> {
    await this.db
      .deleteFrom('courses')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly CourseSummary[]> {
    const rows = await this.db
      .selectFrom('courses')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('teacher_id', '=', teacherId)
      .orderBy('updated_at', 'desc')
      .orderBy('id')
      .execute();
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);
    const [ready, classes] = await Promise.all([
      this.db
        .selectFrom('course_lessons')
        .select(['course_id', (eb) => eb.fn.countAll<string>().as('count')])
        .where('course_id', 'in', ids)
        .where('ready', '=', true)
        .groupBy('course_id')
        .execute(),
      this.classesOf(ids),
    ]);
    const readyOf = new Map(ready.map((row) => [row.course_id, Number(row.count)]));
    return rows.map((row) => {
      const { id, title, subject, grade, language, classIds, updatedAt } = courseFromRows(
        row,
        [],
        classes.get(row.id) ?? [],
      );
      return {
        id,
        title,
        subject,
        grade,
        language,
        lessons: storedUnits(row.units).reduce((sum, unit) => sum + unit.lessonIds.length, 0),
        ready: readyOf.get(row.id) ?? 0,
        classIds,
        updatedAt,
      };
    });
  }

  async listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly Course[]> {
    const rows = await this.db
      .selectFrom('courses')
      .innerJoin('course_classes', 'course_classes.course_id', 'courses.id')
      .selectAll('courses')
      .where('courses.school_id', '=', schoolId)
      .where('course_classes.class_id', '=', classId)
      .orderBy('courses.created_at')
      .orderBy('courses.id')
      .execute();
    return this.whole(rows);
  }

  async standardsByClass(
    schoolId: SchoolId,
    classId: ClassId,
  ): Promise<readonly { readonly standards: readonly string[] }[]> {
    const rows = await this.db
      .selectFrom('course_lessons')
      .innerJoin('course_classes', 'course_classes.course_id', 'course_lessons.course_id')
      .select(['course_lessons.course_id', sql`content -> 'standards'`.as('standards')])
      .where('course_lessons.school_id', '=', schoolId)
      .where('course_classes.class_id', '=', classId)
      .orderBy('course_lessons.course_id')
      .orderBy('course_lessons.id')
      .execute();
    const byCourse = new Map<string, Set<string>>();
    for (const row of rows) {
      const codes = byCourse.get(row.course_id) ?? new Set<string>();
      for (const code of readJson(row.standards) as readonly string[]) codes.add(code);
      byCourse.set(row.course_id, codes);
    }
    return [...byCourse.values()].map((codes) => ({ standards: [...codes] }));
  }

  async findTitles(schoolId: SchoolId, ids: readonly CourseId[]) {
    if (ids.length === 0) return [];
    const rows = await this.db
      .selectFrom('courses')
      .select(['id', 'title'])
      .where('school_id', '=', schoolId)
      .where('id', 'in', ids)
      .execute();
    return rows.map(({ id, title }) => ({ id: id as CourseId, title }));
  }
}

export class PostgresCourseAttemptRepository implements CourseAttemptRepository {
  constructor(private readonly db: Kysely<Database>) {}

  save(attempt: CourseAttempt): Promise<void> {
    return upsert(this.db, 'course_attempts', courseAttemptMapper.toRow(attempt));
  }

  private select(schoolId: SchoolId) {
    return this.db
      .selectFrom('course_attempts')
      .selectAll()
      .where('school_id', '=', schoolId)
      .orderBy('at')
      .orderBy('id');
  }

  async listByCourse(schoolId: SchoolId, courseId: CourseId): Promise<readonly CourseAttempt[]> {
    const rows = await this.select(schoolId).where('course_id', '=', courseId).execute();
    return rows.map(courseAttemptMapper.fromRow);
  }

  async listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly CourseAttempt[]> {
    const rows = await this.select(schoolId).where('student_id', '=', studentId).execute();
    return rows.map(courseAttemptMapper.fromRow);
  }
}

export class PostgresCourseAiLedger implements CourseAiLedger {
  constructor(private readonly db: Kysely<Database>) {}

  reserve(use: Parameters<CourseAiLedger['reserve']>[0]): Promise<boolean> {
    return this.db.transaction().execute(async (trx) => {
      // One request at a time for a teacher: the count below is then never out of date.
      await sql`select pg_advisory_xact_lock(hashtext(${`course-ai:${use.teacherId}:${use.kind}`}))`.execute(
        trx,
      );
      const used = await this.count(trx, use.teacherId, use.kind, use.since);
      if (used >= use.max) return false;
      await trx
        .insertInto('course_ai_uses')
        .values({
          id: use.id,
          school_id: use.schoolId,
          teacher_id: use.teacherId,
          kind: use.kind,
          at: use.at,
        })
        .execute();
      return true;
    });
  }

  async release(id: string): Promise<void> {
    await this.db.deleteFrom('course_ai_uses').where('id', '=', id).execute();
  }

  countSince(teacherId: UserId, kind: CourseAiKind, since: Date): Promise<number> {
    return this.count(this.db, teacherId, kind, since);
  }

  private async count(
    db: Kysely<Database>,
    teacherId: UserId,
    kind: CourseAiKind,
    since: Date,
  ): Promise<number> {
    const row = await db
      .selectFrom('course_ai_uses')
      .select((eb) => eb.fn.countAll<string>().as('count'))
      .where('teacher_id', '=', teacherId)
      .where('kind', '=', kind)
      .where('at', '>=', since)
      .executeTakeFirst();
    return Number(row?.count ?? 0);
  }
}
