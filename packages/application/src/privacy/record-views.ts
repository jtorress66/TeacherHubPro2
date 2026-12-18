import {
  maxListedRecordViews,
  ok,
  recordViewDay,
  type Class,
  type RecordView,
  type RecordViewKind,
  type Result,
  type StudentId,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  RecordViewLog,
  StudentRepository,
  UserRepository,
} from '@thp/ports';
import { mayViewSchool, type SchoolAccessDeps } from '../admin/school-access.ts';
import { fail, type UseCaseError } from '../errors.ts';

export interface RecordViewDeps {
  readonly recordViews: RecordViewLog;
  readonly clock: Clock;
}

/**
 * Notes in the access log that the actor opened these students' records in a class. Called by
 * each use case that shows a student's record, once it has allowed the view.
 */
export async function noteViews(
  deps: RecordViewDeps,
  actor: User,
  cls: Class,
  studentIds: readonly StudentId[],
  kind: RecordViewKind,
): Promise<void> {
  const at = deps.clock.now();
  for (const studentId of new Set(studentIds)) {
    await deps.recordViews.record({
      schoolId: cls.schoolId,
      viewerId: actor.id,
      studentId,
      classId: cls.id,
      kind,
      day: recordViewDay(at),
      at,
    });
  }
}

/** One access-log entry, with names for people to read. */
export interface AccessLogRow {
  readonly view: RecordView;
  readonly viewerName: string;
  readonly studentName: string;
  readonly className: string;
}

/**
 * The school's access log, newest first: who opened which student's record, and when. For the
 * school's admins, principal and owner; never for other teachers.
 */
export class ListRecordViews {
  constructor(
    private readonly deps: SchoolAccessDeps & {
      readonly recordViews: RecordViewLog;
      readonly users: UserRepository;
      readonly classes: ClassRepository;
      readonly students: StudentRepository;
    },
  ) {}

  /** Whether the actor sees the privacy center at all. */
  isOpenTo(actor: User): Promise<boolean> {
    return mayViewSchool(this.deps, actor);
  }

  async execute(input: {
    readonly actor: User;
  }): Promise<Result<readonly AccessLogRow[], UseCaseError>> {
    const { actor } = input;
    if (!(await mayViewSchool(this.deps, actor))) return fail('forbidden');
    const { schoolId } = actor;
    const views = await this.deps.recordViews.listForSchool(schoolId, maxListedRecordViews);
    if (views.length === 0) return ok([]);
    const [users, classes] = await Promise.all([
      this.deps.users.listBySchool(schoolId),
      this.deps.classes.listBySchool(schoolId, { includeArchived: true }),
    ]);
    const people = new Map<string, string>(users.map((u) => [u.id, u.name]));
    const classNames = new Map<string, string>(classes.map((c) => [c.id, c.name]));
    const students = new Map<string, string>();
    for (const classId of new Set(views.map((v) => v.classId))) {
      for (const student of await this.deps.students.listByClass(schoolId, classId)) {
        students.set(student.id, `${student.firstName} ${student.lastName}`);
      }
    }
    return ok(
      views.map((view) => ({
        view,
        viewerName: people.get(view.viewerId) ?? '',
        studentName: students.get(view.studentId) ?? '',
        className: classNames.get(view.classId) ?? '',
      })),
    );
  }
}

/** Who's who in the school (id to name), so its logs show names. For the school's leaders. */
export class ListSchoolNames {
  constructor(private readonly deps: SchoolAccessDeps & { readonly users: UserRepository }) {}

  async execute(input: {
    readonly actor: User;
  }): Promise<Result<ReadonlyMap<string, string>, UseCaseError>> {
    const { actor } = input;
    if (!(await mayViewSchool(this.deps, actor))) return fail('forbidden');
    const users = await this.deps.users.listBySchool(actor.schoolId);
    return ok(new Map(users.map((user) => [user.id as string, user.name])));
  }
}
