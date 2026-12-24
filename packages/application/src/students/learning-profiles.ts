import {
  emptyStudentProfile,
  followUpResults,
  learningProfile,
  ok,
  setStudentProfile,
  shareSupports,
  standardGrowth,
  studentSkills,
  type AuditEventId,
  type Class,
  type ClassId,
  type GrowthPoint,
  type LearningProfile,
  type Result,
  type Student,
  type StudentId,
  type StudentProfile,
  type StudentSkill,
  type SupportLevel,
  type SupportOutcome,
  type SupportPlanId,
  type User,
} from '@thp/domain';
import type {
  AuditLog,
  ClassRepository,
  Clock,
  IdGenerator,
  StudentProfileRepository,
  SupportPlanRepository,
  RecordViewLog,
} from '@thp/ports';
import { findManagedClass } from '../classes/managed-class.ts';
import { noteViews } from '../privacy/record-views.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { loadClassEvidence, type ClassEvidenceDeps } from './class-evidence.ts';

interface StudentInput {
  readonly actor: User;
  readonly classId: ClassId;
  readonly studentId: StudentId;
}

type FindDeps = Pick<ClassEvidenceDeps, 'students'> & { readonly classes: ClassRepository };

/** A student of a class the actor manages; another class's or school's student is not found. */
async function findClassStudent(
  deps: FindDeps,
  input: StudentInput,
): Promise<Result<{ readonly cls: Class; readonly student: Student }, UseCaseError>> {
  const cls = await findManagedClass(deps.classes, input.actor, input.classId);
  if (!cls.ok) return cls;
  const student = await deps.students.findById(cls.value.schoolId, input.studentId);
  return student?.classId === cls.value.id ? ok({ cls: cls.value, student }) : fail('not_found');
}

/** A support plan the student was in, with their before, after and the teacher's outcome. */
export interface ProfilePlan {
  readonly id: SupportPlanId;
  readonly standard: string;
  readonly level: SupportLevel;
  readonly approvedAt: Date;
  readonly before: number | null;
  readonly after: number | null;
  readonly outcome: SupportOutcome | null;
}

export interface LearningProfileView {
  readonly cls: Class;
  readonly student: Student;
  readonly profile: LearningProfile;
  /** Every standard with evidence, most urgent first. */
  readonly skills: readonly StudentSkill[];
  /** Each standard's growth line, oldest first, by code. */
  readonly growth: Readonly<Record<string, readonly GrowthPoint[]>>;
  /** Newest first. */
  readonly plans: readonly ProfilePlan[];
  readonly supports: StudentProfile;
}

/**
 * A student's learning profile: strengths, what they are working on, a growth line per
 * standard, the support plans they were in, and the supports their teacher set. Confirmed
 * results only; no AI. For the class's teacher or a school admin.
 */
export class GetLearningProfile {
  constructor(
    private readonly deps: ClassEvidenceDeps & {
      readonly classes: ClassRepository;
      readonly supportPlans: SupportPlanRepository;
      readonly studentProfiles: StudentProfileRepository;
      readonly recordViews: RecordViewLog;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: StudentInput): Promise<Result<LearningProfileView, UseCaseError>> {
    const found = await findClassStudent(this.deps, input);
    if (!found.ok) return found;
    const { cls, student } = found.value;
    await noteViews(this.deps, input.actor, cls, [student.id], 'learning_profile');
    const [evidence, plans, saved] = await Promise.all([
      loadClassEvidence(this.deps, cls),
      this.deps.supportPlans.listByClass(cls.schoolId, cls.id),
      this.deps.studentProfiles.findById(cls.schoolId, student.id),
    ]);
    const mine = <T extends { readonly studentId: StudentId }>(rows: readonly T[]) =>
      rows.filter((row) => row.studentId === student.id);
    const work = {
      assignments: evidence.assignments,
      grades: mine(evidence.grades),
      submissions: mine(evidence.submissions),
      practice: mine(evidence.practice),
      describe: evidence.describe,
    };
    const skills = studentSkills(work);
    return ok({
      cls,
      student,
      profile: learningProfile(skills),
      skills,
      growth: Object.fromEntries(
        skills.map((skill) => [skill.standard.code, standardGrowth(skill.standard.code, work)]),
      ),
      plans: plans
        .filter((plan) => plan.students.includes(student.id))
        .map((plan): ProfilePlan => {
          const check = evidence.assignments.find((a) => a.id === plan.followUpAssignmentId);
          const row =
            check === undefined
              ? undefined
              : followUpResults({ ...plan, students: [student.id] }, check, work).rows[0];
          return {
            id: plan.id,
            standard: plan.standard,
            level: plan.level,
            approvedAt: plan.approvedAt,
            before: plan.baseline?.[student.id] ?? null,
            after: row?.after ?? null,
            outcome: plan.outcome,
          };
        }),
      supports: saved ?? emptyStudentProfile({ id: student.id, schoolId: cls.schoolId }),
    });
  }
}

/** Saves what helps a student learn and their interests; the activity log notes only that. */
export class SetStudentSupports {
  constructor(
    private readonly deps: FindDeps & {
      readonly studentProfiles: StudentProfileRepository;
      readonly auditLog: AuditLog;
      readonly ids: IdGenerator;
      readonly clock: Clock;
    },
  ) {}

  async execute(
    input: StudentInput & {
      readonly supports: readonly string[];
      readonly interests: readonly string[];
    },
  ): Promise<Result<StudentProfile, UseCaseError>> {
    const found = await findClassStudent(this.deps, input);
    if (!found.ok) return found;
    const { cls, student } = found.value;
    const now = this.deps.clock.now();
    const before = await this.deps.studentProfiles.findById(cls.schoolId, student.id);
    const profile = setStudentProfile(
      { id: student.id, schoolId: cls.schoolId },
      { supports: input.supports, interests: input.interests, shared: before?.shared ?? [] },
      now,
    );
    if (!profile.ok) return profile;
    await this.deps.studentProfiles.save(profile.value);
    await this.deps.auditLog.record({
      id: this.deps.ids.next() as AuditEventId,
      schoolId: cls.schoolId,
      actorId: input.actor.id,
      action: 'student_supports_updated',
      targetId: student.id,
      at: now,
      review: null,
      count: null,
      classId: cls.id,
    });
    return profile;
  }
}

/**
 * Chooses which of a student's supports their family sees on the portal, for the class's teacher or
 * a school admin; none stops sharing. The activity log notes only that it changed.
 */
export class ShareSupports {
  constructor(
    private readonly deps: FindDeps & {
      readonly studentProfiles: StudentProfileRepository;
      readonly auditLog: AuditLog;
      readonly ids: IdGenerator;
      readonly clock: Clock;
    },
  ) {}

  async execute(
    input: StudentInput & { readonly supports: readonly string[] },
  ): Promise<Result<StudentProfile, UseCaseError>> {
    const found = await findClassStudent(this.deps, input);
    if (!found.ok) return found;
    const { cls, student } = found.value;
    const facts = { id: student.id, schoolId: cls.schoolId };
    const saved = await this.deps.studentProfiles.findById(cls.schoolId, student.id);
    const profile = shareSupports(saved ?? emptyStudentProfile(facts), input.supports);
    if (!profile.ok) return profile;
    await this.deps.studentProfiles.save(profile.value);
    await this.deps.auditLog.record({
      id: this.deps.ids.next() as AuditEventId,
      schoolId: cls.schoolId,
      actorId: input.actor.id,
      action:
        profile.value.shared.length > 0 ? 'student_supports_shared' : 'student_supports_unshared',
      targetId: student.id,
      at: this.deps.clock.now(),
      review: null,
      count: null,
      classId: cls.id,
    });
    return profile;
  }
}
