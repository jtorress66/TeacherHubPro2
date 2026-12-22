import {
  createObservation,
  localDateIn,
  observationPatterns,
  ok,
  triedResults,
  type Class,
  type ClassId,
  type Observation,
  type ObservationId,
  type ObservationInput,
  type ObservationPattern,
  type Result,
  type School,
  type Student,
  type StudentId,
  type StudentSupport,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  IdGenerator,
  ObservationRepository,
  SchoolRepository,
  StudentProfileRepository,
  StudentRepository,
} from '@thp/ports';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';

// Learning-differences support, part 4: what a teacher sees a student do, over time. Private to
// the teacher who wrote it: every read and write asks for the actor's own entries only, so school
// admins, colleagues, families and the AI never get one. No AI; the suggestions are fixed rules.

interface StudentRef {
  readonly actor: User;
  readonly classId: ClassId;
  readonly studentId: StudentId;
}

interface FindDeps {
  readonly classes: ClassRepository;
  readonly students: StudentRepository;
  readonly schools: SchoolRepository;
  readonly observations: ObservationRepository;
}

/** A student in a class the actor manages, in a school with 2.0 on. */
async function observedStudent(
  deps: FindDeps,
  input: StudentRef,
): Promise<
  Result<{ readonly cls: Class; readonly student: Student; readonly school: School }, UseCaseError>
> {
  const cls = await findManagedClass(deps.classes, input.actor, input.classId);
  if (!cls.ok) return cls;
  const school = await deps.schools.findById(cls.value.schoolId);
  if (school?.preview !== true) return fail('not_found');
  const student = await deps.students.findById(cls.value.schoolId, input.studentId);
  if (student?.classId !== cls.value.id) return fail('not_found');
  return ok({ cls: cls.value, student, school });
}

/** The actor's own entry about this student, or not found. */
async function ownEntry(
  deps: FindDeps,
  input: StudentRef,
  id: ObservationId,
): Promise<Result<Observation, UseCaseError>> {
  const entry = await deps.observations.find(input.actor.schoolId, id, input.actor.id);
  return entry?.studentId === input.studentId ? ok(entry) : fail('not_found');
}

export interface ObservationLog {
  readonly cls: Class;
  readonly student: Student;
  /** The actor's own entries, the latest day first. */
  readonly observations: readonly Observation[];
  /** Null when the school turned student flags off: the log works, but suggests nothing. */
  readonly patterns: readonly ObservationPattern[] | null;
  readonly tried: ReturnType<typeof triedResults>;
  readonly supports: readonly StudentSupport[];
}

export class GetObservations {
  constructor(
    private readonly deps: FindDeps & {
      readonly studentProfiles: StudentProfileRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(
    input: StudentRef & { readonly timeZone: string },
  ): Promise<Result<ObservationLog, UseCaseError>> {
    const found = await observedStudent(this.deps, input);
    if (!found.ok) return found;
    const { cls, student, school } = found.value;
    const observations = await this.deps.observations.listFor(
      cls.schoolId,
      student.id,
      input.actor.id,
    );
    const profile = await this.deps.studentProfiles.findById(cls.schoolId, student.id);
    const supports = profile?.supports ?? [];
    const today = localDateIn(this.deps.clock.now(), input.timeZone);
    return ok({
      cls,
      student,
      observations,
      patterns: school.features.studentFlags
        ? observationPatterns(observations, supports, today)
        : null,
      tried: triedResults(observations),
      supports,
    });
  }
}

/** Logs what the teacher saw, or changes one of their own entries. */
export class SaveObservation {
  constructor(
    private readonly deps: FindDeps & { readonly ids: IdGenerator; readonly clock: Clock },
  ) {}

  async execute(
    input: StudentRef &
      ObservationInput & { readonly timeZone: string; readonly observationId?: ObservationId },
  ): Promise<Result<Observation, UseCaseError>> {
    const found = await observedStudent(this.deps, input);
    if (!found.ok) return found;
    const now = this.deps.clock.now();
    const { observationId } = input;
    const existing =
      observationId === undefined ? null : await ownEntry(this.deps, input, observationId);
    if (existing !== null && !existing.ok) return existing;
    const observation = createObservation(
      {
        id: existing?.value.id ?? (this.deps.ids.next() as ObservationId),
        schoolId: input.actor.schoolId,
        studentId: found.value.student.id,
        authorId: input.actor.id,
        writtenAt: existing?.value.writtenAt ?? now,
      },
      input,
      localDateIn(now, input.timeZone),
    );
    if (!observation.ok) return observation;
    await this.deps.observations.save(observation.value);
    return observation;
  }
}

/** Deletes one of the teacher's own entries, for good. */
export class DeleteObservation {
  constructor(private readonly deps: FindDeps) {}

  async execute(
    input: StudentRef & { readonly observationId: ObservationId },
  ): Promise<Result<true, UseCaseError>> {
    const found = await observedStudent(this.deps, input);
    if (!found.ok) return found;
    const entry = await ownEntry(this.deps, input, input.observationId);
    if (!entry.ok) return entry;
    await this.deps.observations.delete(input.actor.schoolId, entry.value.id, input.actor.id);
    return ok(true);
  }
}
