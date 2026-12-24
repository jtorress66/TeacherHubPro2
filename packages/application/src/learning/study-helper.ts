import {
  addDays,
  checkHelperMessage,
  helperFlag,
  helperIsOpenFor,
  isLanguage,
  localDateIn,
  newHelperSettings,
  newHelperTurn,
  ok,
  planStandardWeeks,
  questionsLeftToday,
  scrubPersonalDetails,
  setStudentHelper,
  studyHelperLimits,
  updateHelperSettings,
  type Class,
  type ClassId,
  type HelperFlag,
  type Result,
  type StandardInfo,
  type Student,
  type StudentId,
  type StudyHelperSettings,
  type StudyHelperTurn,
  type StudyHelperTurnId,
  type User,
} from '@thp/domain';
import type {
  StudentProfileRepository,
  AssignmentRepository,
  AttachmentRepository,
  ClassRepository,
  Clock,
  GradeRepository,
  HelperLine,
  IdGenerator,
  LearningPathRepository,
  LessonPlanRepository,
  SampleSchoolRepository,
  SchoolRepository,
  StudentRepository,
  StudyHelperSettingsRepository,
  StudyHelperTurnRepository,
  StudyHelperWriter,
  SubmissionRepository,
} from '@thp/ports';
import { schoolBook, type SchoolBookDeps } from '../standards/school-book.ts';
import { isReady, openLink, type LinkDeps } from '../assignments/student-portal.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { ChatRun } from '../marketing/chat.ts';
import { supportAreasOf } from './student-support-areas.ts';

// TeacherHubPro 2.0 step 2.9: an AI study helper on the student link. It is off until the
// teacher turns it on, guides instead of answering, stays within the class's current standards,
// and the teacher reads every conversation. Nothing that identifies a student reaches the AI.

const dayMs = 24 * 60 * 60 * 1000;
/** The student's page shows the last two weeks of questions. */
const shownDays = 14;
/** Most open assignment questions sent so the helper knows which answers not to give. */
const maxAvoid = 20;
const maxAvoidLength = 300;

interface HelperDeps extends SchoolBookDeps {
  readonly classes: ClassRepository;
  readonly schools: SchoolRepository;
  readonly sampleSchools: SampleSchoolRepository;
  readonly students: StudentRepository;
  readonly assignments: AssignmentRepository;
  readonly attachments: AttachmentRepository;
  readonly grades: GradeRepository;
  readonly submissions: SubmissionRepository;
  readonly lessonPlans: LessonPlanRepository;
  readonly learningPaths: LearningPathRepository;
  readonly studyHelperSettings: StudyHelperSettingsRepository;
  readonly studyHelperTurns: StudyHelperTurnRepository;
  readonly clock: Clock;
}

const closedGrades = new Set(['graded', 'late', 'excused']);

/** The class's open work for this student: ready, and not yet graded or confirmed. */
async function openAssignments(deps: HelperDeps, student: Student) {
  const [assignments, grades] = await Promise.all([
    deps.assignments.listByClass(student.schoolId, student.classId),
    deps.grades.listByStudent(student.schoolId, student.id),
  ]);
  const closed = new Set(
    grades.filter((grade) => closedGrades.has(grade.status)).map((grade) => grade.assignmentId),
  );
  const open = [];
  for (const assignment of assignments) {
    if (closed.has(assignment.id) || !(await isReady(deps, assignment))) continue;
    const submission = await deps.submissions.findFor(student.schoolId, student.id, assignment.id);
    if (submission?.status !== 'confirmed') open.push(assignment);
  }
  return open;
}

/**
 * What the student may study: this week's planned standards, those of their open assignments,
 * then those of their assigned learning paths, each once.
 */
async function topicsFor(
  deps: HelperDeps,
  student: Student,
  settings: StudyHelperSettings,
): Promise<{ topics: StandardInfo[]; avoid: string[] }> {
  const today = localDateIn(deps.clock.now(), settings.timeZone);
  const [plans, open, paths] = await Promise.all([
    deps.lessonPlans.listByClass(student.schoolId, student.classId),
    openAssignments(deps, student),
    deps.learningPaths.listByStudent(student.schoolId, student.id),
  ]);
  const thisWeek = plans.flatMap((plan) =>
    planStandardWeeks(plan.body)
      .filter((week) => week.weekStart <= today && today < addDays(week.weekStart, 7))
      .flatMap((week) => week.codes),
  );
  const assigned = open.flatMap((assignment) => [
    ...assignment.standards,
    ...assignment.questions.flatMap((question) => question.standards),
  ]);
  const pathCodes = paths
    .filter((path) => path.status === 'assigned')
    .flatMap((path) => path.standards);
  const codes = [...new Set([...thisWeek, ...assigned, ...pathCodes])];
  const avoid = open
    .flatMap((assignment) => assignment.questions.map((question) => question.prompt))
    .slice(0, maxAvoid)
    .map((prompt) => prompt.slice(0, maxAvoidLength));
  const { describe } = await schoolBook(deps, student.schoolId);
  return { topics: codes.map(describe), avoid };
}

/** The class's settings as saved, or as they start: off, at 20 a day. */
async function settingsOf(deps: HelperDeps, cls: Class): Promise<StudyHelperSettings> {
  return (
    (await deps.studyHelperSettings.find(cls.schoolId, cls.id)) ??
    newHelperSettings({
      schoolId: cls.schoolId,
      classId: cls.id,
      timeZone: 'UTC',
      now: deps.clock.now(),
    })
  );
}

/** Whether the school lets the helper run: a preview school, with AI on and not a sample. */
async function helperAllowed(deps: HelperDeps, student: Student): Promise<boolean | null> {
  const school = await deps.schools.findById(student.schoolId);
  if (school?.preview !== true) return null;
  return school.features.ai && (await deps.sampleSchools.find(student.schoolId)) === null;
}

const recentTurns = (deps: HelperDeps, student: Student) =>
  deps.studyHelperTurns.listForStudent(
    student.schoolId,
    student.id,
    new Date(deps.clock.now().getTime() - shownDays * dayMs),
  );

export interface StudyHelperView {
  readonly open: boolean;
  readonly firstName: string;
  readonly className: string;
  readonly topics: readonly StandardInfo[];
  /** The last two weeks of questions, oldest first. */
  readonly turns: readonly StudyHelperTurn[];
  readonly left: number;
  readonly limit: number;
  /** A question is waiting for its reply. */
  readonly waiting: boolean;
}

/** The student's study helper: whether it is open, what they may ask about, and their chat. */
export class OpenStudyHelper {
  constructor(private readonly deps: HelperDeps & LinkDeps) {}

  async execute(input: { readonly token: string }): Promise<Result<StudyHelperView, UseCaseError>> {
    const holder = await openLink(this.deps, input.token);
    if (!holder.ok) return holder;
    const { student } = holder.value;
    const allowed = await helperAllowed(this.deps, student);
    const cls = await this.deps.classes.findById(student.schoolId, student.classId);
    if (allowed === null || cls === null) return fail('not_found');
    const settings = await settingsOf(this.deps, cls);
    const turns = await recentTurns(this.deps, student);
    const isOpen = allowed && helperIsOpenFor(settings, student.id);
    return ok({
      open: isOpen,
      firstName: student.firstName,
      className: cls.name,
      topics: isOpen ? (await topicsFor(this.deps, student, settings)).topics : [],
      turns,
      left: questionsLeftToday(settings, turns, this.deps.clock.now()),
      limit: settings.dailyLimit,
      waiting: turns.some((turn) => turn.status === 'pending'),
    });
  }
}

/**
 * Queues a student's question on one of their topics, with personal details removed: one
 * question at a time, within the teacher's daily limit.
 */
export class AskStudyHelper {
  constructor(private readonly deps: HelperDeps & LinkDeps & { readonly ids: IdGenerator }) {}

  async execute(input: {
    readonly token: string;
    readonly standard: string;
    readonly message: string;
    readonly language: string;
  }): Promise<Result<{ readonly turnId: StudyHelperTurnId }, UseCaseError>> {
    const holder = await openLink(this.deps, input.token);
    if (!holder.ok) return holder;
    const { student } = holder.value;
    const allowed = await helperAllowed(this.deps, student);
    const cls = await this.deps.classes.findById(student.schoolId, student.classId);
    if (allowed === null || cls === null) return fail('not_found');
    const settings = await settingsOf(this.deps, cls);
    if (!allowed || !helperIsOpenFor(settings, student.id)) return fail('forbidden');
    const message = checkHelperMessage(input.message);
    if (!message.ok) return message;
    const { topics } = await topicsFor(this.deps, student, settings);
    if (!topics.some((topic) => topic.code === input.standard)) return fail('not_found');
    const turns = await recentTurns(this.deps, student);
    const now = this.deps.clock.now();
    if (
      turns.some((turn) => turn.status === 'pending') ||
      questionsLeftToday(settings, turns, now) === 0
    ) {
      return fail('rate_limited');
    }
    const turn = newHelperTurn({
      id: this.deps.ids.next() as StudyHelperTurnId,
      schoolId: student.schoolId,
      classId: student.classId,
      studentId: student.id,
      standard: input.standard,
      message: scrubPersonalDetails(message.value),
      language: isLanguage(input.language) ? input.language : 'en',
      now,
    });
    await this.deps.studyHelperTurns.enqueue(turn);
    return ok({ turnId: turn.id });
  }
}

/** The earlier exchanges sent as context: answered help and redirects, never a concern. */
function historyOf(turns: readonly StudyHelperTurn[], current: StudyHelperTurn): HelperLine[] {
  return turns
    .filter(
      (turn) =>
        turn.id !== current.id &&
        turn.status === 'answered' &&
        turn.kind !== 'concern' &&
        turn.reply !== null,
    )
    .slice(-studyHelperLimits.history)
    .flatMap((turn) => [
      { from: 'student' as const, text: turn.message },
      { from: 'helper' as const, text: turn.reply ?? '' },
    ]);
}

/**
 * The worker answers the oldest waiting question with the helper. A question whose student or
 * class lost the helper meanwhile is not answered (and does not count).
 */
export class RunNextStudyHelperTurn {
  constructor(
    private readonly deps: HelperDeps & {
      readonly studyHelper: StudyHelperWriter;
      readonly studentProfiles: StudentProfileRepository;
    },
  ) {}

  async execute(): Promise<ChatRun> {
    const turn = await this.deps.studyHelperTurns.claimNext();
    if (turn === null) return 'idle';
    const [student, cls] = await Promise.all([
      this.deps.students.findById(turn.schoolId, turn.studentId),
      this.deps.classes.findById(turn.schoolId, turn.classId),
    ]);
    const settings = cls === null ? null : await settingsOf(this.deps, cls);
    if (
      student === null ||
      cls === null ||
      settings === null ||
      (await helperAllowed(this.deps, student)) !== true ||
      !helperIsOpenFor(settings, student.id)
    ) {
      await this.deps.studyHelperTurns.fail(turn.id);
      return 'failed';
    }
    const { topics, avoid } = await topicsFor(this.deps, student, settings);
    const topic = (await schoolBook(this.deps, turn.schoolId)).describe(turn.standard);
    const areasOf = await supportAreasOf(this.deps, student.schoolId, [student.id], true);
    const reply = await this.deps.studyHelper.reply({
      subject: cls.subject,
      grade: cls.grade,
      language: turn.language,
      topic: { code: topic.code, description: topic.description },
      standards: topics.map((t) => ({ code: t.code, description: t.description })),
      avoid,
      history: historyOf(await recentTurns(this.deps, student), turn),
      message: turn.message,
      supports: areasOf(student.id),
    });
    if (!reply.ok) {
      await this.deps.studyHelperTurns.fail(turn.id);
      return 'failed';
    }
    await this.deps.studyHelperTurns.answer(
      turn.id,
      reply.value.kind,
      reply.value.kind === 'concern' ? null : reply.value.reply,
    );
    return 'answered';
  }
}

/** Questions are deleted a year after they were asked. */
export class SweepOldHelperTurns {
  constructor(
    private readonly deps: {
      readonly studyHelperTurns: StudyHelperTurnRepository;
      readonly clock: Clock;
    },
  ) {}

  execute(): Promise<number> {
    const cutoff = new Date(
      this.deps.clock.now().getTime() - studyHelperLimits.retentionDays * dayMs,
    );
    return this.deps.studyHelperTurns.deleteBefore(cutoff);
  }
}

interface ClassRef {
  readonly actor: User;
  readonly classId: ClassId;
}

export interface HelperStudentRow {
  readonly studentId: StudentId;
  readonly name: string;
  readonly on: boolean;
  readonly flag: HelperFlag | null;
  /** Oldest first. */
  readonly turns: readonly StudyHelperTurn[];
}

export interface ClassStudyHelper {
  readonly cls: Class;
  readonly settings: StudyHelperSettings;
  /** Flagged conversations first, then the latest question, then by name. */
  readonly students: readonly HelperStudentRow[];
}

const lastAt = (row: HelperStudentRow): number => row.turns.at(-1)?.createdAt.getTime() ?? 0;
const flagRank = (row: HelperStudentRow): number =>
  row.flag === 'concern' ? 0 : row.flag === 'off_topic' ? 1 : 2;

/** The class's settings and every student's conversation, for its teacher or an admin. */
export class GetClassStudyHelper {
  constructor(private readonly deps: HelperDeps) {}

  async execute(input: ClassRef): Promise<Result<ClassStudyHelper, UseCaseError>> {
    const found = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!found.ok) return found;
    const cls = found.value;
    const [settings, roster, turns] = await Promise.all([
      settingsOf(this.deps, cls),
      this.deps.students.listByClass(cls.schoolId, cls.id),
      this.deps.studyHelperTurns.listByClass(cls.schoolId, cls.id),
    ]);
    const students = roster.map((student): HelperStudentRow => {
      const own = turns.filter((turn) => turn.studentId === student.id);
      return {
        studentId: student.id,
        name: `${student.firstName} ${student.lastName}`,
        on: !settings.offStudents.includes(student.id),
        flag: helperFlag(own),
        turns: own,
      };
    });
    students.sort(
      (a, b) => flagRank(a) - flagRank(b) || lastAt(b) - lastAt(a) || a.name.localeCompare(b.name),
    );
    return ok({ cls, settings, students });
  }
}

/** Turns the class's helper on or off and sets its daily limit, in the teacher's time zone. */
export class SaveStudyHelperSettings {
  constructor(private readonly deps: HelperDeps) {}

  async execute(
    input: ClassRef & {
      readonly enabled: boolean;
      readonly dailyLimit: number;
      readonly timeZone: string;
    },
  ): Promise<Result<StudyHelperSettings, UseCaseError>> {
    const found = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!found.ok) return found;
    const school = await this.deps.schools.findById(input.actor.schoolId);
    if (input.enabled && school?.features.ai === false) return fail('ai_off_for_school');
    const updated = updateHelperSettings(
      await settingsOf(this.deps, found.value),
      { enabled: input.enabled, dailyLimit: input.dailyLimit },
      input.timeZone,
      this.deps.clock.now(),
    );
    if (!updated.ok) return updated;
    await this.deps.studyHelperSettings.save(updated.value);
    return ok(updated.value);
  }
}

/** Turns the helper off (or back on) for one student of the class. */
export class SetStudentStudyHelper {
  constructor(private readonly deps: HelperDeps) {}

  async execute(
    input: ClassRef & { readonly studentId: StudentId; readonly on: boolean },
  ): Promise<Result<StudyHelperSettings, UseCaseError>> {
    const found = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!found.ok) return found;
    const student = await this.deps.students.findById(input.actor.schoolId, input.studentId);
    if (student?.classId !== input.classId) return fail('not_found');
    const settings = setStudentHelper(
      await settingsOf(this.deps, found.value),
      student.id,
      input.on,
      this.deps.clock.now(),
    );
    await this.deps.studyHelperSettings.save(settings);
    return ok(settings);
  }
}
