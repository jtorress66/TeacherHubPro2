import {
  createStudentContacts,
  ok,
  pickupList,
  type ClassId,
  type ContactsForm,
  type EmergencyContact,
  type Result,
  type Student,
  type StudentContacts,
  type StudentId,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  StudentContactsRepository,
  StudentRepository,
} from '@thp/ports';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { byName } from './roster-order.ts';

interface ContactsDeps {
  readonly classes: ClassRepository;
  readonly students: StudentRepository;
  readonly studentContacts: StudentContactsRepository;
}

/** A student of the actor's school, in a class they teach or (as an admin) run. */
async function managedStudent(
  deps: ContactsDeps,
  actor: User,
  studentId: StudentId,
): Promise<Result<Student, UseCaseError>> {
  const student = await deps.students.findById(actor.schoolId, studentId);
  if (student === null) return fail('not_found');
  const cls = await findManagedClass(deps.classes, actor, student.classId);
  return cls.ok ? ok(student) : cls;
}

/** A student's guardians and emergency contacts; null when none were saved yet. */
export class GetStudentContacts {
  constructor(private readonly deps: ContactsDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly studentId: StudentId;
  }): Promise<Result<StudentContacts | null, UseCaseError>> {
    const student = await managedStudent(this.deps, input.actor, input.studentId);
    if (!student.ok) return student;
    return ok(await this.deps.studentContacts.find(student.value.schoolId, student.value.id));
  }
}

/** Replaces a student's contacts with what the teacher or admin typed (blank rows are dropped). */
export class SaveStudentContacts {
  constructor(private readonly deps: ContactsDeps & { readonly clock: Clock }) {}

  async execute(input: {
    readonly actor: User;
    readonly studentId: StudentId;
    readonly form: ContactsForm;
  }): Promise<Result<StudentContacts, UseCaseError>> {
    const student = await managedStudent(this.deps, input.actor, input.studentId);
    if (!student.ok) return student;
    const contacts = createStudentContacts({
      schoolId: student.value.schoolId,
      studentId: student.value.id,
      form: input.form,
      updatedAt: this.deps.clock.now(),
    });
    if (!contacts.ok) return contacts;
    await this.deps.studentContacts.save(contacts.value);
    return ok(contacts.value);
  }
}

export interface PickupRow {
  readonly student: Student;
  /** The guardians allowed to pick the student up. */
  readonly pickUp: readonly string[];
  readonly emergency: readonly EmergencyContact[];
}

/** The class's printable pickup sheet: who may collect each student, and whom to call. */
export class ClassPickupList {
  constructor(private readonly deps: ContactsDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
  }): Promise<Result<readonly PickupRow[], UseCaseError>> {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const { schoolId } = cls.value;
    const roster = [...(await this.deps.students.listByClass(schoolId, cls.value.id))].sort(byName);
    const saved = await this.deps.studentContacts.findMany(
      schoolId,
      roster.map((s) => s.id),
    );
    const byStudent = new Map(saved.map((c) => [c.studentId, c]));
    return ok(
      roster.map((student) => {
        const contacts = byStudent.get(student.id);
        return contacts === undefined
          ? { student, pickUp: [], emergency: [] }
          : { student, ...pickupList(contacts) };
      }),
    );
  }
}
