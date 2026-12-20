import {
  ok,
  setSpokenAnswers,
  studentTools,
  type AuditEventId,
  type ClassId,
  type Result,
  type StudentId,
  type StudentSupport,
  type StudentTools,
  type User,
} from '@thp/domain';
import type {
  AuditLog,
  ClassRepository,
  Clock,
  IdGenerator,
  SchoolRepository,
  StudentProfileRepository,
} from '@thp/ports';
import { mayManageSchool, type SchoolAccessDeps } from '../admin/school-access.ts';
import { openStudent, type LinkDeps, type StudentKey } from '../assignments/student-portal.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';

// Learning-differences support, part 1: the supports a teacher sets for a student become tools on
// the student's own pages. Supports are needs, never a diagnosis; no AI is involved.

/**
 * The tools a student's link or pass opens: those their teacher's supports turn on. Null in a
 * school outside the 2.0 preview, whose pages show no tools at all.
 */
export class GetStudentTools {
  constructor(
    private readonly deps: LinkDeps & {
      readonly schools: SchoolRepository;
      readonly studentProfiles: StudentProfileRepository;
    },
  ) {}

  async execute(input: {
    readonly key: StudentKey;
  }): Promise<Result<StudentTools | null, UseCaseError>> {
    const holder = await openStudent(this.deps, input.key);
    if (!holder.ok) return holder;
    const { student } = holder.value;
    const school = await this.deps.schools.findById(student.schoolId);
    if (school === null) return fail('not_found');
    if (!school.preview) return ok(null);
    const profile = await this.deps.studentProfiles.findById(student.schoolId, student.id);
    return ok(studentTools(profile?.supports ?? [], school));
  }
}

/** Lets students with the spoken-answers support speak instead of type, or stops it. */
export class SetSpokenAnswers {
  constructor(
    private readonly deps: SchoolAccessDeps & {
      readonly schools: SchoolRepository;
      readonly auditLog: AuditLog;
      readonly ids: IdGenerator;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly on: boolean;
  }): Promise<Result<boolean, UseCaseError>> {
    const { actor, on } = input;
    if (!(await mayManageSchool(this.deps, actor))) return fail('forbidden');
    const school = await this.deps.schools.findById(actor.schoolId);
    if (school === null) return fail('not_found');
    if (school.spokenAnswers === on) return ok(on);
    await this.deps.schools.save(setSpokenAnswers(school, on));
    await this.deps.auditLog.record({
      id: this.deps.ids.next() as AuditEventId,
      schoolId: actor.schoolId,
      actorId: actor.id,
      action: on ? 'school_spoken_answers_turned_on' : 'school_spoken_answers_turned_off',
      targetId: null,
      at: this.deps.clock.now(),
      review: null,
      count: null,
      classId: null,
    });
    return ok(on);
  }
}

/** Each student of a class who has supports, with them, for the roster's marker. */
export class ListClassSupports {
  constructor(
    private readonly deps: {
      readonly classes: ClassRepository;
      readonly students: LinkDeps['students'];
      readonly studentProfiles: StudentProfileRepository;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
  }): Promise<Result<Readonly<Record<StudentId, readonly StudentSupport[]>>, UseCaseError>> {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const roster = await this.deps.students.listByClass(cls.value.schoolId, cls.value.id);
    const profiles = await this.deps.studentProfiles.findByIds(
      cls.value.schoolId,
      roster.map((student) => student.id),
    );
    return ok(
      Object.fromEntries(
        profiles
          .filter((profile) => profile.supports.length > 0)
          .map((profile) => [profile.id, profile.supports]),
      ),
    );
  }
}
