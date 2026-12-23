import {
  addDays,
  classSkills,
  materialAreasOf,
  materialSupportAreas,
  setStudentProfile,
  emptyStudentProfile,
  createSupportPlan,
  describeStandard,
  groupScoreRange,
  isSupportLevel,
  localDateIn,
  missedQuestions,
  ok,
  type AuditEventId,
  type Class,
  type ClassId,
  type Job,
  type JobFailure,
  type JobId,
  type Language,
  type LocalDate,
  type Result,
  type SkillGroupMember,
  type StandardInfo,
  type StudentId,
  type StudentProfile,
  type StudentSupport,
  type SupportLevel,
  type SupportPlan,
  type SupportPlanDraft,
  type SupportPlanEdits,
  type SupportPlanId,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  IdGenerator,
  JobQueue,
  SampleSchoolRepository,
  SchoolRepository,
  StudentProfileRepository,
  SubscriptionRepository,
  SupportPlanRepository,
  SupportPlanWriter,
} from '@thp/ports';
import { checkAiAccess } from '../accounts/ai-access.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { recordApproval, type ApprovalLogDeps } from '../security/approvals.ts';
import { loadClassEvidence, type ClassEvidence, type ClassEvidenceDeps } from './class-evidence.ts';

export const supportPlanJobKind = 'support_plan.draft';
/** How many of the group's most-missed questions the AI sees. */
export const missedQuestionsSent = 5;
/** A missed question's text is cut to this length before it is sent. */
export const maxMissedQuestionLength = 300;

/** One skill group: a standard and a level in a class. */
export interface SupportGroupInput {
  readonly actor: User;
  readonly classId: ClassId;
  readonly standard: string;
  readonly level: SupportLevel;
}

interface DraftPayload {
  readonly classId: ClassId;
  readonly standard: string;
  readonly level: SupportLevel;
  readonly language: Language;
}

interface DraftResult {
  readonly classId: ClassId;
  readonly standard: string;
  readonly level: SupportLevel;
  readonly students: number;
  readonly draft: Omit<SupportPlanDraft, 'supports'> & Partial<Pick<SupportPlanDraft, 'supports'>>;
}

type EvidenceDeps = ClassEvidenceDeps & { readonly classes: ClassRepository };

/** Each group member's profile by their ID; a student without one has none. */
async function profilesOf(
  deps: { readonly studentProfiles: StudentProfileRepository },
  cls: Class,
  members: readonly SkillGroupMember[],
): Promise<ReadonlyMap<StudentId, StudentProfile>> {
  const profiles = await deps.studentProfiles.findByIds(
    cls.schoolId,
    members.map((member) => member.studentId),
  );
  return new Map(profiles.map((profile) => [profile.id, profile]));
}

/** The group's students as the class's skills put them now; empty when there is nobody. */
function membersOf(evidence: ClassEvidence, standard: string, level: unknown): SkillGroupMember[] {
  if (!isSupportLevel(level)) return [];
  const skill = classSkills(evidence).find((k) => k.standard.code === standard);
  return skill === undefined ? [] : [...skill.groups[level]];
}

/**
 * Asks the AI for a support plan for one skill group. For the class's teacher or a school
 * admin; the group must have students and the school AI access.
 */
export class RequestSupportPlan {
  constructor(
    private readonly deps: EvidenceDeps & {
      readonly jobs: JobQueue;
      readonly subscriptions: SubscriptionRepository;
      readonly schools: SchoolRepository;
      readonly sampleSchools: SampleSchoolRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: SupportGroupInput): Promise<Result<Job, UseCaseError>> {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const evidence = await loadClassEvidence(this.deps, cls.value);
    if (membersOf(evidence, input.standard, input.level).length === 0) return fail('empty_group');
    const access = await checkAiAccess(this.deps, input.actor);
    if (!access.ok) return access;
    const payload: DraftPayload = {
      classId: cls.value.id,
      standard: input.standard,
      level: input.level,
      language: input.actor.language,
    };
    return ok(
      await this.deps.jobs.enqueue({
        schoolId: input.actor.schoolId,
        ownerId: input.actor.id,
        kind: supportPlanJobKind,
        payload,
      }),
    );
  }
}

const shortened = (text: string): string =>
  text.length <= maxMissedQuestionLength
    ? text
    : `${text.slice(0, maxMissedQuestionLength - 1).trimEnd()}…`;

/** The prompts of the questions the group lost most points on, most first. */
function missedPrompts(
  evidence: ClassEvidence,
  standard: string,
  members: readonly SkillGroupMember[],
): string[] {
  const prompts = new Map(
    evidence.assignments.flatMap((a) => a.questions.map((q) => [`${a.id}/${q.id}`, q.prompt])),
  );
  return missedQuestions({
    assignments: evidence.assignments,
    submissions: evidence.submissions,
    code: standard,
    students: members.map((m) => m.studentId),
    limit: missedQuestionsSent,
  }).flatMap((missed) => {
    const prompt = prompts.get(`${missed.assignmentId}/${missed.questionId}`)?.trim() ?? '';
    return prompt === '' ? [] : [shortened(prompt)];
  });
}

/**
 * Drafts the plan from the class as it is when the job runs. The AI is sent the standard, the
 * group's level, size and score range, the class's subject and grade, and the text of the
 * questions the group missed most, and the areas (never the supports, or whose) its students have
 * supports in: never a name, an ID, an answer or one student's score.
 */
export class SupportPlanHandler implements JobHandler {
  readonly kind = supportPlanJobKind;

  constructor(
    private readonly deps: EvidenceDeps & {
      readonly supportPlanWriter: SupportPlanWriter;
      readonly studentProfiles: StudentProfileRepository;
    },
  ) {}

  async handle(job: Job): Promise<Result<DraftResult, { readonly code: JobFailure }>> {
    const payload = job.payload as DraftPayload;
    const cls = await this.deps.classes.findById(job.schoolId, payload.classId);
    if (cls === null) return { ok: false, error: { code: 'failed' } };
    const evidence = await loadClassEvidence(this.deps, cls);
    const members = membersOf(evidence, payload.standard, payload.level);
    if (members.length === 0) return { ok: false, error: { code: 'failed' } };
    const { code, description } = describeStandard(payload.standard);
    const profiles = [...(await profilesOf(this.deps, cls, members)).values()];
    const areas = new Set(profiles.flatMap((profile) => materialAreasOf(profile.supports)));
    const draft = await this.deps.supportPlanWriter.write({
      standard: { code, description },
      level: payload.level,
      students: members.length,
      range: groupScoreRange(members),
      subject: cls.subject,
      grade: cls.grade,
      language: payload.language,
      missedQuestions: missedPrompts(evidence, payload.standard, members),
      supportAreas: materialSupportAreas.filter((area) => areas.has(area)),
    });
    if (!draft.ok) return draft;
    return ok({
      classId: cls.id,
      standard: payload.standard,
      level: payload.level,
      students: members.length,
      draft: draft.value,
    });
  }
}

/** The AI's draft as the teacher opens it, with its review date as a date. */
export interface SupportPlanDraftView {
  readonly cls: Class;
  readonly standard: StandardInfo;
  readonly level: SupportLevel;
  readonly students: number;
  readonly draft: SupportPlanDraft;
  readonly reviewDate: LocalDate;
  /** The group's students now, with the supports each has, to choose who gets a suggested one. */
  readonly members: readonly {
    readonly id: StudentId;
    readonly name: string;
    readonly supports: readonly StudentSupport[];
  }[];
}

/** Opens the AI's draft for the teacher who asked; anyone else finds nothing. */
export class GetSupportPlanDraft {
  constructor(
    private readonly deps: EvidenceDeps & {
      readonly studentProfiles: StudentProfileRepository;
      readonly jobs: JobQueue;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly jobId: JobId;
    readonly timeZone: string;
  }): Promise<Result<SupportPlanDraftView, UseCaseError>> {
    const job = await this.deps.jobs.findForOwner(
      input.actor.schoolId,
      input.actor.id,
      input.jobId,
    );
    if (job?.kind !== supportPlanJobKind || job.status !== 'completed') return fail('not_found');
    const result = job.result as DraftResult;
    const cls = await findManagedClass(this.deps.classes, input.actor, result.classId);
    if (!cls.ok) return fail('not_found');
    const today = localDateIn(this.deps.clock.now(), input.timeZone);
    const evidence = await loadClassEvidence(this.deps, cls.value);
    const members = membersOf(evidence, result.standard, result.level);
    const profiles = await profilesOf(this.deps, cls.value, members);
    const roster = await this.deps.students.listByClass(cls.value.schoolId, cls.value.id);
    // A draft written before plans suggested supports has none.
    const draft = { ...result.draft, supports: result.draft.supports ?? [] };
    return ok({
      cls: cls.value,
      standard: describeStandard(result.standard),
      level: result.level,
      students: result.students,
      draft,
      members: roster
        .filter((student) => members.some((member) => member.studentId === student.id))
        .map((student) => ({
          id: student.id,
          name: `${student.firstName} ${student.lastName}`,
          supports: profiles.get(student.id)?.supports ?? [],
        })),
      reviewDate: addDays(today, result.draft.reviewInDays),
    });
  }
}

/**
 * Saves the plan the teacher approved, as they edited it, with the group's students at that
 * moment, and logs the approval with how many students it covers. A suggested support is turned on
 * only for the students the teacher ticked, beside those they already have.
 */
export class ApproveSupportPlan {
  constructor(
    private readonly deps: EvidenceDeps &
      ApprovalLogDeps & {
        readonly supportPlans: SupportPlanRepository;
        readonly studentProfiles: StudentProfileRepository;
        readonly ids: IdGenerator;
      },
  ) {}

  async execute(
    input: SupportGroupInput & { readonly timeZone: string; readonly edits: SupportPlanEdits },
  ): Promise<Result<SupportPlan, UseCaseError>> {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const evidence = await loadClassEvidence(this.deps, cls.value);
    const members = membersOf(evidence, input.standard, input.level);
    if (members.length === 0) return fail('empty_group');
    const now = this.deps.clock.now();
    const profiles = await profilesOf(this.deps, cls.value, members);
    const has = (id: string, support: string) =>
      [...profiles.values()].some(
        (profile) => profile.id === id && profile.supports.some((one) => one === support),
      );
    const plan = createSupportPlan(
      {
        id: this.deps.ids.next() as SupportPlanId,
        schoolId: cls.value.schoolId,
        classId: cls.value.id,
        teacherId: input.actor.id,
        standard: input.standard,
        level: input.level,
        students: members.map((m) => m.studentId),
        approvedAt: now,
        baseline: Object.fromEntries(members.map((m) => [m.studentId, m.percent])),
      },
      {
        ...input.edits,
        // The plan records what it turned on, not what a student already had.
        supports: (input.edits.supports ?? []).map(({ support, students }) => ({
          support,
          students: students.filter((id) => !has(id, support)),
        })),
      },
      localDateIn(now, input.timeZone),
    );
    if (!plan.ok) return plan;
    await this.deps.supportPlans.save(plan.value);
    await this.turnOn(input.actor, plan.value, profiles);
    await recordApproval(this.deps, {
      actor: input.actor,
      action: 'ai_support_plan_approved',
      schoolId: cls.value.schoolId,
      targetId: plan.value.id,
      classId: cls.value.id,
      count: plan.value.students.length,
    });
    return plan;
  }
  /** Adds the plan's supports to each ticked student's own, and logs each change. */
  private async turnOn(
    actor: User,
    plan: SupportPlan,
    profiles: ReadonlyMap<StudentId, StudentProfile>,
  ): Promise<void> {
    for (const id of plan.students) {
      const added = plan.supports.filter((row) => row.students.includes(id));
      if (added.length === 0) continue;
      const facts = { id, schoolId: plan.schoolId };
      const before = profiles.get(id) ?? emptyStudentProfile(facts);
      const after = setStudentProfile(
        facts,
        {
          supports: [...before.supports, ...added.map((row) => row.support)],
          interests: before.interests,
          shared: before.shared,
        },
        plan.approvedAt,
      );
      if (!after.ok) continue;
      await this.deps.studentProfiles.save(after.value);
      await this.deps.auditLog.record({
        id: this.deps.ids.next() as AuditEventId,
        schoolId: plan.schoolId,
        actorId: actor.id,
        action: 'student_supports_updated',
        targetId: id,
        at: plan.approvedAt,
        review: null,
        count: null,
        classId: plan.classId,
      });
    }
  }
}
