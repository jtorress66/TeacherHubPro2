import {
  classSkills,
  ok,
  skillsNeedingAttention,
  studentSkills,
  type Class,
  type ClassId,
  type ClassSkill,
  type Result,
  type StudentId,
  type StudentSkill,
  type User,
} from '@thp/domain';
import type { ClassRepository } from '@thp/ports';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { loadClassEvidence, type ClassEvidenceDeps } from './class-evidence.ts';

export type StudentSkillsDeps = ClassEvidenceDeps & { readonly classes: ClassRepository };

/**
 * One student's level on each standard their class tests, from teacher-confirmed grades only,
 * with their game practice beside it. For the class's teacher or a school admin.
 */
export class GetStudentSkills {
  constructor(private readonly deps: StudentSkillsDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
    readonly studentId: StudentId;
  }): Promise<Result<readonly StudentSkill[], UseCaseError>> {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const student = await this.deps.students.findById(cls.value.schoolId, input.studentId);
    if (student?.classId !== cls.value.id) return fail('not_found');
    const evidence = await loadClassEvidence(this.deps, cls.value);
    const mine = <T extends { readonly studentId: StudentId }>(rows: readonly T[]) =>
      rows.filter((row) => row.studentId === student.id);
    return ok(
      studentSkills({
        assignments: evidence.assignments,
        grades: mine(evidence.grades),
        submissions: mine(evidence.submissions),
        practice: mine(evidence.practice),
        describe: evidence.describe,
      }),
    );
  }
}

/** A class's standards with its students in groups. For the class's teacher or a school admin. */
export class GetClassSkills {
  constructor(private readonly deps: StudentSkillsDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
  }): Promise<
    Result<{ readonly cls: Class; readonly skills: readonly ClassSkill[] }, UseCaseError>
  > {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    return ok({
      cls: cls.value,
      skills: classSkills(await loadClassEvidence(this.deps, cls.value)),
    });
  }
}

/** How many standards each class shows on the Command Center. */
export const intelligenceStandardsPerClass = 5;

export interface ClassIntelligence {
  readonly cls: Class;
  readonly skills: readonly ClassSkill[];
}

/**
 * The Command Center's Classroom Intelligence: for each of the teacher's own classes, the
 * standards needing attention first, with at least one student levelled.
 */
export class GetClassroomIntelligence {
  constructor(private readonly deps: StudentSkillsDeps) {}

  async execute(input: { readonly actor: User }): Promise<readonly ClassIntelligence[]> {
    const { actor } = input;
    const classes = await this.deps.classes.listByTeacher(actor.schoolId, actor.id);
    return Promise.all(
      classes.map(async (cls) => ({
        cls,
        skills: skillsNeedingAttention(
          classSkills(await loadClassEvidence(this.deps, cls)),
          intelligenceStandardsPerClass,
        ),
      })),
    );
  }
}
