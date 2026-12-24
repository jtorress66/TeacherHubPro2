import {
  assignProject,
  checkProjectRequest,
  createRubric,
  editProject,
  err,
  invalid,
  newProject,
  planStandardCodes,
  ok,
  projectAssignment,
  projectLimits,
  type Assignment,
  type AssignmentId,
  type Class,
  type ClassId,
  type GradeCategory,
  type GradeCategoryId,
  type Job,
  type JobFailure,
  type Language,
  type MaterialSupportArea,
  type Project,
  type ProjectContent,
  type ProjectCriterion,
  type ProjectId,
  type QuestionId,
  type Result,
  type RubricId,
  type StandardInfo,
  type User,
  type UserId,
} from '@thp/domain';
import type {
  AssignmentRepository,
  ClassRepository,
  Clock,
  GradeCategoryRepository,
  IdGenerator,
  JobQueue,
  LessonPlanRepository,
  ProjectRepository,
  ProjectWriter,
  RubricRepository,
  SampleSchoolRepository,
  SchoolRepository,
  SubscriptionRepository,
} from '@thp/ports';
import { schoolBook, type SchoolBookDeps } from '../standards/school-book.ts';
import { checkAiAccess } from '../accounts/ai-access.ts';
import {
  classAssignment,
  openStudent,
  type PortalDeps,
  type StudentKey,
} from '../assignments/student-portal.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { recordApproval, type ApprovalLogDeps } from '../security/approvals.ts';

export const projectJobKind = 'project.draft';

interface ProjectDeps extends SchoolBookDeps {
  readonly classes: ClassRepository;
  readonly projects: ProjectRepository;
}
interface AiAccessDeps {
  readonly subscriptions: SubscriptionRepository;
  readonly schools: SchoolRepository;
  readonly sampleSchools: SampleSchoolRepository;
  readonly clock: Clock;
}

export interface ProjectRef {
  readonly actor: User;
  readonly projectId: ProjectId;
}

/** The project and its class, if the actor manages the class. */
async function findProject(
  deps: ProjectDeps,
  input: ProjectRef,
): Promise<Result<{ readonly project: Project; readonly cls: Class }, UseCaseError>> {
  const project = await deps.projects.findById(input.actor.schoolId, input.projectId);
  if (project === null) return fail('not_found');
  const cls = await findManagedClass(deps.classes, input.actor, project.classId);
  if (!cls.ok) return cls;
  return ok({ project, cls: cls.value });
}

interface DraftPayload {
  readonly classId: ClassId;
  readonly ownerId: UserId;
  readonly standards: readonly string[];
  readonly angle: string | null;
  readonly days: number;
  readonly language: Language;
  /** Missing on jobs queued before learning supports. */
  readonly supports?: readonly MaterialSupportArea[];
}

/**
 * TeacherHubPro 2.0: asks the AI for a real-world project on one to three standards. For the
 * class's teacher or a school admin, with AI access.
 */
export class RequestProject {
  constructor(private readonly deps: ProjectDeps & AiAccessDeps & { readonly jobs: JobQueue }) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
    readonly standards: readonly string[];
    readonly angle: string | null;
    readonly days: number;
    readonly supports?: readonly string[];
  }): Promise<Result<Job, UseCaseError>> {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const checked = checkProjectRequest(input);
    if (!checked.ok) return checked;
    const access = await checkAiAccess(this.deps, input.actor);
    if (!access.ok) return access;
    const payload: DraftPayload = {
      classId: cls.value.id,
      ownerId: input.actor.id,
      ...checked.value,
      language: input.actor.language,
    };
    return ok(
      await this.deps.jobs.enqueue({
        schoolId: input.actor.schoolId,
        ownerId: input.actor.id,
        kind: projectJobKind,
        payload,
      }),
    );
  }
}

/**
 * Drafts the project and keeps it as the teacher's draft. The AI is sent the class's subject and
 * grade, the standards, the teacher's angle, the days and the language: nothing about any student.
 */
export class ProjectHandler implements JobHandler {
  readonly kind = projectJobKind;

  constructor(
    private readonly deps: ProjectDeps & {
      readonly projectWriter: ProjectWriter;
      readonly ids: IdGenerator;
      readonly clock: Clock;
    },
  ) {}

  async handle(
    job: Job,
  ): Promise<Result<{ readonly projectId: ProjectId }, { readonly code: JobFailure }>> {
    const payload = job.payload as DraftPayload;
    const cls = await this.deps.classes.findById(job.schoolId, payload.classId);
    if (cls === null) return err({ code: 'failed' });
    const { describe } = await schoolBook(this.deps, job.schoolId);
    const draft = await this.deps.projectWriter.write({
      subject: cls.subject,
      grade: cls.grade,
      standards: payload.standards.map((code) => {
        const { description } = describe(code);
        return { code, description };
      }),
      angle: payload.angle,
      days: payload.days,
      language: payload.language,
      supports: payload.supports ?? [],
    });
    if (!draft.ok) return draft;
    const project = newProject(
      {
        id: this.deps.ids.next() as ProjectId,
        schoolId: cls.schoolId,
        classId: cls.id,
        ownerId: payload.ownerId,
        standards: payload.standards,
        angle: payload.angle,
        language: payload.language,
      },
      draft.value,
      this.deps.clock.now(),
    );
    await this.deps.projects.save(project);
    return ok({ projectId: project.id });
  }
}

export interface ClassProjects {
  readonly cls: Class;
  /** Newest first. */
  readonly projects: readonly Project[];
  /** The standards the class's assignments and lesson plans name, to build a project on. */
  readonly suggestions: readonly StandardInfo[];
}

/** A class's projects, with the standards its work already names. */
export class ListClassProjects {
  constructor(
    private readonly deps: ProjectDeps & {
      readonly assignments: AssignmentRepository;
      readonly lessonPlans: LessonPlanRepository;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
  }): Promise<Result<ClassProjects, UseCaseError>> {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const { schoolId, id } = cls.value;
    const [projects, assignments, plans] = await Promise.all([
      this.deps.projects.listByClass(schoolId, id),
      this.deps.assignments.listByClass(schoolId, id),
      this.deps.lessonPlans.listByClass(schoolId, id),
    ]);
    const codes = new Set([
      ...assignments.flatMap((assignment) => assignment.standards),
      ...plans.flatMap((plan) => planStandardCodes(plan.body)),
    ]);
    const { describe } = await schoolBook(this.deps, cls.value.schoolId);
    return ok({ cls: cls.value, projects, suggestions: [...codes].map(describe) });
  }
}

export interface ProjectView {
  readonly cls: Class;
  readonly project: Project;
  readonly standards: readonly StandardInfo[];
  /** The class's grade categories, to assign it to. */
  readonly categories: readonly GradeCategory[];
}

/** A project as the teacher opens it, with its standards and the class's grade categories. */
export class GetProject {
  constructor(
    private readonly deps: ProjectDeps & { readonly gradeCategories: GradeCategoryRepository },
  ) {}

  async execute(input: ProjectRef): Promise<Result<ProjectView, UseCaseError>> {
    const found = await findProject(this.deps, input);
    if (!found.ok) return found;
    const { project, cls } = found.value;
    const categories = await this.deps.gradeCategories.listByClass(cls.schoolId, cls.id);
    const { describe } = await schoolBook(this.deps, cls.schoolId);
    return ok({ cls, project, standards: project.standards.map(describe), categories });
  }
}

/** The teacher's changes to a draft. */
export class UpdateProject {
  constructor(private readonly deps: ProjectDeps & { readonly clock: Clock }) {}

  async execute(
    input: ProjectRef & { readonly content: ProjectContent },
  ): Promise<Result<Project, UseCaseError>> {
    const found = await findProject(this.deps, input);
    if (!found.ok) return found;
    const edited = editProject(found.value.project, input.content, this.deps.clock.now());
    if (!edited.ok) return edited;
    await this.deps.projects.save(edited.value);
    return edited;
  }
}

/** A draft the teacher no longer wants; an assigned project stays with its assignment. */
export class DeleteProject {
  constructor(private readonly deps: ProjectDeps) {}

  async execute(input: ProjectRef): Promise<Result<void, UseCaseError>> {
    const found = await findProject(this.deps, input);
    if (!found.ok) return found;
    if (found.value.project.status !== 'draft') return invalid('status', 'not_allowed');
    await this.deps.projects.delete(found.value.project.schoolId, found.value.project.id);
    return ok(undefined);
  }
}

type AssignDeps = ProjectDeps &
  ApprovalLogDeps & {
    readonly gradeCategories: GradeCategoryRepository;
    readonly assignments: AssignmentRepository;
    readonly rubrics: RubricRepository;
  };

/**
 * The teacher approves the project: it becomes an assignment in the chosen grade category, each
 * part to hand in an open question graded with the project's rubric. Students see it from then
 * on. With `saveRubric`, the rubric is also kept in the teacher's rubrics, its levels named in
 * the teacher's words.
 */
export class AssignProject {
  constructor(private readonly deps: AssignDeps) {}

  async execute(
    input: ProjectRef & {
      readonly categoryId: GradeCategoryId;
      readonly points: number;
      readonly dueDate: string | null;
      readonly saveRubric: { readonly levels: readonly string[] } | null;
    },
  ): Promise<Result<{ readonly project: Project; readonly assignment: Assignment }, UseCaseError>> {
    const found = await findProject(this.deps, input);
    if (!found.ok) return found;
    const { project, cls } = found.value;
    if (project.status !== 'draft') return invalid('status', 'not_allowed');
    const categories = await this.deps.gradeCategories.listByClass(cls.schoolId, cls.id);
    if (!categories.some((category) => category.id === input.categoryId)) return fail('not_found');
    const assignment = projectAssignment(project, {
      id: this.deps.ids.next() as AssignmentId,
      categoryId: input.categoryId,
      points: input.points,
      dueDate: input.dueDate,
      questionIds: project.deliverables.map(() => this.deps.ids.next() as QuestionId),
    });
    if (!assignment.ok) return assignment;
    const rubric =
      input.saveRubric === null ? null : this.rubricOf(input.actor, project, input.saveRubric);
    if (rubric !== null && !rubric.ok) return rubric;
    const now = this.deps.clock.now();
    await this.deps.assignments.save(assignment.value);
    const assigned = assignProject(project, assignment.value.id, now);
    await this.deps.projects.save(assigned);
    if (rubric !== null) await this.deps.rubrics.save(rubric.value);
    await recordApproval(this.deps, {
      actor: input.actor,
      action: 'ai_project_assigned',
      schoolId: project.schoolId,
      targetId: assignment.value.id,
      classId: project.classId,
    });
    return ok({ project: assigned, assignment: assignment.value });
  }

  private rubricOf(actor: User, project: Project, save: { readonly levels: readonly string[] }) {
    return createRubric({
      id: this.deps.ids.next() as RubricId,
      schoolId: actor.schoolId,
      teacherId: actor.id,
      title: project.title,
      levels: save.levels
        .slice(0, projectLimits.levels)
        .map((label, index) => ({ label, points: projectLimits.levels - index })),
      criteria: project.criteria.map((row: ProjectCriterion) => ({
        name: row.name,
        descriptors: row.descriptors,
      })),
      language: project.language,
      now: this.deps.clock.now(),
    });
  }
}

/** What a student sees of a project: the problem, the steps, the materials and the rubric. */
export interface StudentProjectView {
  readonly title: string;
  readonly scenario: string;
  readonly days: readonly (readonly string[])[];
  readonly materials: readonly string[];
  readonly criteria: readonly ProjectCriterion[];
  readonly standards: readonly string[];
  readonly language: Language;
}

/** The project behind an assignment the student may open; not found for any other assignment. */
export class GetStudentProject {
  constructor(private readonly deps: PortalDeps & { readonly projects: ProjectRepository }) {}

  async execute(
    input: StudentKey & { readonly assignmentId: AssignmentId },
  ): Promise<Result<StudentProjectView, UseCaseError>> {
    const holder = await openStudent(this.deps, input);
    if (!holder.ok) return holder;
    const assignment = await classAssignment(this.deps, holder.value, input.assignmentId);
    if (!assignment.ok) return assignment;
    const project = await this.deps.projects.findByAssignment(
      assignment.value.schoolId,
      assignment.value.id,
    );
    if (project === null) return fail('not_found');
    return ok({
      title: project.title,
      scenario: project.scenario,
      days: project.days,
      materials: project.materials,
      criteria: project.criteria,
      standards: project.standards,
      language: project.language,
    });
  }
}
