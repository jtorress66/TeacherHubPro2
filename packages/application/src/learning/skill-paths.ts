import {
  classPathFocuses,
  classSkills,
  createPathRequest,
  focusLevels,
  focusOf,
  ok,
  skillPathLessons,
  type Class,
  type ClassId,
  type Job,
  type LearningPath,
  type LearningPathId,
  type PathStatus,
  type Result,
  type SkillPathFocus,
  type StudentId,
  type User,
} from '@thp/domain';
import type {
  StudentProfileRepository,
  Clock,
  JobQueue,
  SampleSchoolRepository,
  SchoolRepository,
  SubscriptionRepository,
} from '@thp/ports';
import { checkAiAccess } from '../accounts/ai-access.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import { consentGate, type ConsentGateDeps } from '../consents/consent-rules.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { byName } from '../students/roster-order.ts';
import { loadClassEvidence } from '../students/class-evidence.ts';
import type { StudentSkillsDeps } from '../students/student-skills.ts';
import { supportAreasOf } from './student-support-areas.ts';
import {
  historyOf,
  learningPathJobKind,
  type LearningPathPayload,
  type PathDeps,
} from './learning-paths.ts';

/** One student's suggested path, and the open path already made for it. */
export interface SkillPathRow {
  readonly studentId: StudentId;
  readonly name: string;
  /** Null without enough evidence: nothing is suggested. */
  readonly focus: SkillPathFocus | null;
  readonly current: { readonly pathId: LearningPathId; readonly status: PathStatus } | null;
}

type SkillPathDeps = StudentSkillsDeps & PathDeps;

const sameStandards = (path: LearningPath, focus: SkillPathFocus): boolean =>
  path.focus === focus.focus &&
  path.standards.length === focus.standards.length &&
  focus.standards.every((standard) => path.standards.includes(standard.code));

/** The newest draft or assigned path of the same kind and standards. */
function currentPath(
  paths: readonly LearningPath[],
  studentId: StudentId,
  focus: SkillPathFocus | null,
): SkillPathRow['current'] {
  if (focus === null) return null;
  const open = paths.filter(
    (path) =>
      path.studentId === studentId && path.status !== 'archived' && sameStandards(path, focus),
  );
  const newest = open.at(-1);
  return newest === undefined ? null : { pathId: newest.id, status: newest.status };
}

async function suggestionsFor(deps: SkillPathDeps, cls: Class) {
  const evidence = await loadClassEvidence(deps, cls);
  const roster = await deps.students.listByClass(cls.schoolId, cls.id);
  return { roster: [...roster].sort(byName), focuses: classPathFocuses(classSkills(evidence)) };
}

/**
 * TeacherHubPro 2.0: a suggested learning path for each student of a class, from their
 * confirmed skill levels (reteach, practice or stretch). For the class's teacher or an admin.
 */
export class SuggestSkillPaths {
  constructor(private readonly deps: SkillPathDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
  }): Promise<
    Result<{ readonly cls: Class; readonly rows: readonly SkillPathRow[] }, UseCaseError>
  > {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const { roster, focuses } = await suggestionsFor(this.deps, cls.value);
    const paths = await this.deps.learningPaths.listByClass(cls.value.schoolId, cls.value.id);
    return ok({
      cls: cls.value,
      rows: roster.map((student) => {
        const focus = focuses.get(student.id) ?? null;
        return {
          studentId: student.id,
          name: `${student.firstName} ${student.lastName}`,
          focus,
          current: currentPath(paths, student.id, focus),
        };
      }),
    });
  }
}

export interface SkillPathsInput {
  readonly actor: User;
  readonly classId: ClassId;
  readonly studentIds: readonly StudentId[];
  readonly subject: string;
  readonly grade: string;
  readonly language?: string;
  /** Build in each student's own learning-support areas (only the areas reach the AI). */
  readonly studentSupports?: boolean;
}

/**
 * Queues an AI draft for each ticked student who has a suggestion, at their kind's level, with
 * their standards. The writer is sent the standards, never a name, ID or score. Needs AI access;
 * students without AI permission are skipped. Nothing reaches students until the teacher assigns.
 */
export class RequestSkillPaths {
  constructor(
    private readonly deps: SkillPathDeps &
      ConsentGateDeps & {
        readonly jobs: JobQueue;
        readonly studentProfiles: StudentProfileRepository;
        readonly subscriptions: SubscriptionRepository;
        readonly schools: SchoolRepository;
        readonly sampleSchools: SampleSchoolRepository;
        readonly clock: Clock;
      },
  ) {}

  async execute(input: SkillPathsInput): Promise<Result<readonly Job[], UseCaseError>> {
    const { actor } = input;
    const cls = await findManagedClass(this.deps.classes, actor, input.classId);
    if (!cls.ok) return cls;
    const base = {
      subject: input.subject,
      grade: input.grade,
      language: input.language ?? actor.language,
      lessonCount: skillPathLessons,
      topic: null,
    };
    const valid = createPathRequest({ ...base, level: focusLevels.practice });
    if (!valid.ok) return valid;
    const access = await checkAiAccess(this.deps, actor);
    if (!access.ok) return access;
    const { roster, focuses } = await suggestionsFor(this.deps, cls.value);
    const ticked = new Set(input.studentIds);
    const asked = roster.filter((student) => ticked.has(student.id) && focuses.has(student.id));
    if (asked.length === 0) return fail('not_found');
    const gate = await consentGate(this.deps, actor.schoolId);
    const students = asked.filter((student) => gate.aiAllowedFor(student));
    if (students.length === 0) return fail('no_ai_permission');
    const areasOf = await supportAreasOf(
      this.deps,
      actor.schoolId,
      students.map((student) => student.id),
      input.studentSupports === true,
    );
    const jobs: Job[] = [];
    for (const student of students) {
      const focus = focuses.get(student.id);
      if (focus === undefined) continue;
      const { paths, attempts } = await historyOf(this.deps, actor, student.id, input.subject);
      const latest = paths.at(-1);
      const earlier = focusOf(latest === undefined ? [] : [latest], attempts);
      const request = createPathRequest({
        ...base,
        level: focusLevels[focus.focus],
        review: earlier.review,
        mastered: earlier.mastered,
        focus: focus.focus,
        standards: focus.standards,
        supports: areasOf(student.id),
      });
      if (!request.ok) return request;
      const payload: LearningPathPayload = {
        request: request.value,
        studentId: student.id,
        classId: cls.value.id,
      };
      jobs.push(
        await this.deps.jobs.enqueue({
          schoolId: actor.schoolId,
          ownerId: actor.id,
          kind: learningPathJobKind,
          payload,
        }),
      );
    }
    return ok(jobs);
  }
}
