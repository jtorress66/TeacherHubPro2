import {
  adaptableText,
  checkAdaptation,
  invalid,
  ok,
  parseMaterialSupports,
  sourceKeyOf,
  suggestedStudents,
  withoutStudents,
  type AdaptedText,
  type Assignment,
  type AssignmentId,
  type AssignmentVersion,
  type AssignmentVersionId,
  type ClassId,
  type Job,
  type JobFailure,
  type JobId,
  type Language,
  type MaterialSupportArea,
  type Result,
  type Student,
  type StudentId,
  type User,
} from '@thp/domain';
import type {
  AssignmentAdapter,
  AssignmentRepository,
  AssignmentVersionRepository,
  ClassRepository,
  Clock,
  JobQueue,
  SampleSchoolRepository,
  SchoolRepository,
  StudentProfileRepository,
  StudentRepository,
  SubscriptionRepository,
} from '@thp/ports';
import { checkAiAccess } from '../accounts/ai-access.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { findClassAssignment, type AssignmentInput } from '../gradebook/assignments.ts';
import { findEditableClass } from '../gradebook/gradebook-access.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { recordApproval, type ApprovalLogDeps } from '../security/approvals.ts';

export const adaptationJobKind = 'assignment.adapt';

interface AdaptationPayload {
  readonly classId: ClassId;
  readonly assignmentId: AssignmentId;
  readonly areas: readonly MaterialSupportArea[];
  readonly language: Language;
}

interface AdaptationResult {
  readonly classId: ClassId;
  readonly assignmentId: AssignmentId;
  readonly areas: readonly MaterialSupportArea[];
  /** The original's wording the draft was written from. */
  readonly sourceKey: string;
  readonly text: AdaptedText;
}

interface AssignmentDeps {
  readonly classes: ClassRepository;
  readonly assignments: AssignmentRepository;
}

/**
 * Asks the AI for a version of an assignment written for areas of need. For the class's teacher
 * (or a school admin); needs AI access and at least one question whose wording may change.
 */
export class RequestAdaptation {
  constructor(
    private readonly deps: AssignmentDeps & {
      readonly jobs: JobQueue;
      readonly subscriptions: SubscriptionRepository;
      readonly schools: SchoolRepository;
      readonly sampleSchools: SampleSchoolRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(
    input: AssignmentInput & { readonly areas: readonly string[] },
  ): Promise<Result<Job, UseCaseError>> {
    const cls = await findEditableClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const found = await findClassAssignment(this.deps.assignments, cls.value, input.assignmentId);
    if (!found.ok) return found;
    const areas = parseMaterialSupports('areas', input.areas);
    if (!areas.ok) return areas;
    if (areas.value.length === 0) return invalid('areas', 'required');
    if (adaptableText(found.value).questions.length === 0) return fail('no_questions');
    const access = await checkAiAccess(this.deps, input.actor);
    if (!access.ok) return access;
    const payload: AdaptationPayload = {
      classId: cls.value.id,
      assignmentId: found.value.id,
      areas: areas.value,
      language: input.actor.language,
    };
    return ok(
      await this.deps.jobs.enqueue({
        schoolId: input.actor.schoolId,
        ownerId: input.actor.id,
        kind: adaptationJobKind,
        payload,
      }),
    );
  }
}

/**
 * Drafts the version from the assignment as it is when the job runs. The AI is sent the title,
 * the areas and the wording only: never answers, model answers, rubrics, students or the class.
 */
export class AdaptationHandler implements JobHandler {
  readonly kind = adaptationJobKind;

  constructor(
    private readonly deps: {
      readonly assignments: AssignmentRepository;
      readonly assignmentAdapter: AssignmentAdapter;
    },
  ) {}

  async handle(job: Job): Promise<Result<AdaptationResult, { readonly code: JobFailure }>> {
    const { classId, assignmentId, areas, language } = job.payload as AdaptationPayload;
    const assignment = await this.deps.assignments.findById(job.schoolId, assignmentId);
    if (assignment === null) return { ok: false, error: { code: 'failed' } };
    const text = await this.deps.assignmentAdapter.adapt({
      title: assignment.title,
      areas,
      language,
      text: adaptableText(assignment),
    });
    if (!text.ok) return text;
    const checked = checkAdaptation(assignment, text.value);
    if (!checked.ok) return { ok: false, error: { code: 'invalid_output' } };
    return ok({
      classId,
      assignmentId,
      areas,
      sourceKey: sourceKeyOf(assignment),
      text: checked.value,
    });
  }
}

/** A finished draft beside its original, with the class to choose students from. */
export interface AdaptationDraft {
  readonly classId: ClassId;
  readonly assignment: Assignment;
  readonly areas: readonly MaterialSupportArea[];
  readonly text: AdaptedText;
  /** False once the teacher has changed the original's wording: it must be drafted again. */
  readonly current: boolean;
  readonly students: readonly Student[];
  /** Students whose supports fall in the chosen areas, for the teacher to confirm or change. */
  readonly suggested: readonly StudentId[];
}

type DraftDeps = AssignmentDeps & {
  readonly jobs: JobQueue;
  readonly students: StudentRepository;
  readonly studentProfiles: StudentProfileRepository;
};

async function openDraft(
  deps: DraftDeps,
  actor: User,
  jobId: JobId,
): Promise<Result<AdaptationDraft, UseCaseError>> {
  const job = await deps.jobs.findForOwner(actor.schoolId, actor.id, jobId);
  if (job?.kind !== adaptationJobKind || job.status !== 'completed') return fail('not_found');
  const result = job.result as AdaptationResult;
  const cls = await findManagedClass(deps.classes, actor, result.classId);
  if (!cls.ok) return fail('not_found');
  const found = await findClassAssignment(deps.assignments, cls.value, result.assignmentId);
  if (!found.ok) return fail('not_found');
  const students = await deps.students.listByClass(cls.value.schoolId, cls.value.id);
  const profiles = await deps.studentProfiles.findByIds(
    cls.value.schoolId,
    students.map((student) => student.id),
  );
  const suggested = suggestedStudents(
    result.areas,
    profiles.map((profile) => ({ studentId: profile.id, supports: profile.supports })),
  );
  return ok({
    classId: cls.value.id,
    assignment: found.value,
    areas: result.areas,
    text: result.text,
    current: sourceKeyOf(found.value) === result.sourceKey,
    students,
    suggested: students.map((s) => s.id).filter((id) => suggested.includes(id)),
  });
}

/** Opens the AI's draft for the teacher who asked; anyone else finds nothing. */
export class GetAdaptationDraft {
  constructor(private readonly deps: DraftDeps) {}

  execute(input: {
    readonly actor: User;
    readonly jobId: JobId;
  }): Promise<Result<AdaptationDraft, UseCaseError>> {
    return openDraft(this.deps, input.actor, input.jobId);
  }
}

/**
 * Saves the teacher's checked (and perhaps edited) version for the students they chose, moves
 * those students out of any other version of the assignment, and logs the approval.
 */
export class ApproveAdaptation {
  constructor(
    private readonly deps: DraftDeps &
      ApprovalLogDeps & { readonly assignmentVersions: AssignmentVersionRepository },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly jobId: JobId;
    readonly text: AdaptedText;
    readonly studentIds: readonly StudentId[];
  }): Promise<Result<AssignmentVersion, UseCaseError>> {
    const draft = await openDraft(this.deps, input.actor, input.jobId);
    if (!draft.ok) return draft;
    const cls = await findEditableClass(this.deps.classes, input.actor, draft.value.classId);
    if (!cls.ok) return cls;
    if (!draft.value.current) return fail('assignment_changed');
    const checked = checkAdaptation(draft.value.assignment, input.text);
    if (!checked.ok) return fail('adaptation_invalid');
    const chosen = [...new Set(input.studentIds)];
    if (chosen.length === 0) return fail('empty_group');
    const roster = new Set<string>(draft.value.students.map((student) => student.id));
    if (!chosen.every((id) => roster.has(id))) return fail('not_found');
    const { schoolId } = cls.value;
    const assignmentId = draft.value.assignment.id;
    for (const other of await this.deps.assignmentVersions.listByAssignment(
      schoolId,
      assignmentId,
    )) {
      if (other.studentIds.some((id) => chosen.includes(id))) {
        await this.deps.assignmentVersions.save(withoutStudents(other, chosen));
      }
    }
    const version: AssignmentVersion = {
      id: this.deps.ids.next() as AssignmentVersionId,
      schoolId,
      assignmentId,
      areas: draft.value.areas,
      text: checked.value,
      studentIds: chosen,
      sourceKey: sourceKeyOf(draft.value.assignment),
      approvedBy: input.actor.id,
      approvedAt: this.deps.clock.now(),
    };
    await this.deps.assignmentVersions.save(version);
    await recordApproval(this.deps, {
      actor: input.actor,
      action: 'ai_assignment_version_approved',
      schoolId,
      targetId: assignmentId,
      classId: cls.value.id,
      count: chosen.length,
    });
    return ok(version);
  }
}

/** A version, and whether it still applies (false once the original's wording changed). */
export interface ListedVersion {
  readonly version: AssignmentVersion;
  readonly current: boolean;
}

/** An assignment's approved versions, oldest first, for its teacher. */
export class ListAssignmentVersions {
  constructor(
    private readonly deps: AssignmentDeps & {
      readonly assignmentVersions: AssignmentVersionRepository;
    },
  ) {}

  async execute(input: AssignmentInput): Promise<Result<readonly ListedVersion[], UseCaseError>> {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const found = await findClassAssignment(this.deps.assignments, cls.value, input.assignmentId);
    if (!found.ok) return found;
    const key = sourceKeyOf(found.value);
    const versions = await this.deps.assignmentVersions.listByAssignment(
      cls.value.schoolId,
      found.value.id,
    );
    return ok(versions.map((version) => ({ version, current: version.sourceKey === key })));
  }
}

/** Removes a version; its students see the original again. */
export class DeleteAssignmentVersion {
  constructor(
    private readonly deps: AssignmentDeps & {
      readonly assignmentVersions: AssignmentVersionRepository;
    },
  ) {}

  async execute(
    input: AssignmentInput & { readonly versionId: AssignmentVersionId },
  ): Promise<Result<true, UseCaseError>> {
    const cls = await findEditableClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const found = await findClassAssignment(this.deps.assignments, cls.value, input.assignmentId);
    if (!found.ok) return found;
    const version = await this.deps.assignmentVersions.findById(
      cls.value.schoolId,
      input.versionId,
    );
    if (version?.assignmentId !== found.value.id) return fail('not_found');
    await this.deps.assignmentVersions.delete(cls.value.schoolId, version.id);
    return ok(true);
  }
}
