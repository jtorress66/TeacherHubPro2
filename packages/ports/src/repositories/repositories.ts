import type {
  Observation,
  ObservationId,
  Attachment,
  FamilyCard,
  Project,
  GrowthGoal,
  ImpactReport,
  Pilot,
  ResourceReport,
  SharedFilter,
  SharedOrder,
  SharedResource,
  SharedResourceId,
  SharedStatus,
  Reflection,
  MaterialReview,
  HelperReplyKind,
  StudyHelperSettings,
  StudyHelperTurn,
  StudyHelperTurnId,
  CalendarFeed,
  CanvaConnection,
  MicrosoftConnection,
  ClassroomConnection,
  FormsExport,
  StudentInsight,
  PrepBatch,
  PrepBatchId,
  StudentNote,
  StudentProfile,
  StudentNoteId,
  StudentLink,
  AiGeneration,
  GenerationSummary,
  PresentationSummary,
  AssignmentId,
  AssignmentVersion,
  GameVersion,
  AttendanceSession,
  Assignment,
  Class,
  ClassId,
  Email,
  Game,
  GameId,
  GameHomework,
  GameHomeworkId,
  GamePlay,
  LiveAnswer,
  LearningPath,
  LearningPathId,
  LessonAttempt,
  PortalLink,
  SubscriptionId,
  TrialReminderKind,
  LivePlayer,
  LiveSession,
  LiveSessionId,
  Grade,
  GradeCategory,
  GradeCategoryId,
  LessonPlan,
  PlanFolder,
  PlanFolderId,
  PlanTemplate,
  Presentation,
  Rubric,
  SubPacket,
  DateRange,
  LocalDate,
  ReportCardComment,
  School,
  SchoolId,
  Semester,
  SemesterId,
  Student,
  StudentId,
  Submission,
  Subscription,
  SupportPlan,
  User,
  UserId,
} from '@thp/domain';
import type { BatchFindable, Deletable, ScopedRepository } from './scoped-repository.ts';

/** A school is its own scope. */
export interface SchoolRepository {
  findById(id: SchoolId): Promise<School | null>;
  save(school: School): Promise<void>;
}

export interface UserRepository extends ScopedRepository<User> {
  /** Unscoped on purpose: sign-in finds a user by email before the school is known. */
  findByEmail(email: Email): Promise<User | null>;
  listBySchool(schoolId: SchoolId): Promise<readonly User[]>;
}

export interface ClassListOptions {
  /** Archived classes are left out unless asked for. */
  readonly includeArchived?: boolean;
}

export interface ClassRepository extends ScopedRepository<Class>, Deletable<Class> {
  listByTeacher(
    schoolId: SchoolId,
    teacherId: UserId,
    options?: ClassListOptions,
  ): Promise<readonly Class[]>;
  listBySchool(schoolId: SchoolId, options?: ClassListOptions): Promise<readonly Class[]>;
  countBySemester(schoolId: SchoolId, semesterId: SemesterId): Promise<number>;
}

/** A student number is unique within a class; saving a duplicate is refused (it throws). */
export interface StudentRepository extends ScopedRepository<Student>, Deletable<Student> {
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly Student[]>;
  /** Saves all the students or none of them. */
  saveMany(students: readonly Student[]): Promise<void>;
}

export interface SemesterRepository extends ScopedRepository<Semester>, Deletable<Semester> {
  listBySchool(schoolId: SchoolId): Promise<readonly Semester[]>;
}

export interface LessonPlanRepository extends ScopedRepository<LessonPlan>, Deletable<LessonPlan> {
  listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly LessonPlan[]>;
  /** The plans linked to a class, oldest first. */
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly LessonPlan[]>;
  /** Moves the folder's plans to Unfiled. */
  unfileFolder(schoolId: SchoolId, folderId: PlanFolderId): Promise<void>;
}

export interface PlanFolderRepository extends ScopedRepository<PlanFolder>, Deletable<PlanFolder> {
  listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly PlanFolder[]>;
}

export interface PlanTemplateRepository
  extends ScopedRepository<PlanTemplate>, Deletable<PlanTemplate> {
  listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly PlanTemplate[]>;
}

export interface AiGenerationRepository
  extends ScopedRepository<AiGeneration>, Deletable<AiGeneration> {
  /** Newest first. */
  listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly GenerationSummary[]>;
}

export interface PresentationRepository
  extends ScopedRepository<Presentation>, Deletable<Presentation> {
  /** Most recently updated first. */
  listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly PresentationSummary[]>;
  /** The ones chosen for a class, most recently updated first. */
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly PresentationSummary[]>;
}

export interface RubricRepository extends ScopedRepository<Rubric>, Deletable<Rubric> {
  /** Most recently updated first. */
  listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly Rubric[]>;
}

/** One substitute packet per class. */
export interface SubPacketRepository {
  findByClass(schoolId: SchoolId, classId: ClassId): Promise<SubPacket | null>;
  save(packet: SubPacket): Promise<void>;
}

export interface GradeCategoryRepository
  extends ScopedRepository<GradeCategory>, Deletable<GradeCategory> {
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly GradeCategory[]>;
}

export interface AssignmentRepository
  extends ScopedRepository<Assignment>, Deletable<Assignment>, BatchFindable<Assignment> {
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly Assignment[]>;
  countByCategory(schoolId: SchoolId, categoryId: GradeCategoryId): Promise<number>;
}

/** One grade per student and assignment: saving another replaces it. */
export interface GradeRepository extends ScopedRepository<Grade> {
  findFor(
    schoolId: SchoolId,
    studentId: StudentId,
    assignmentId: AssignmentId,
  ): Promise<Grade | null>;
  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly Grade[]>;
  listByAssignment(schoolId: SchoolId, assignmentId: AssignmentId): Promise<readonly Grade[]>;
  /** Every grade for the given assignments (a class's gradebook in one read). */
  listByAssignments(
    schoolId: SchoolId,
    assignmentIds: readonly AssignmentId[],
  ): Promise<readonly Grade[]>;
  deleteByAssignment(schoolId: SchoolId, assignmentId: AssignmentId): Promise<void>;
}

export interface SubmissionRepository
  extends ScopedRepository<Submission>, BatchFindable<Submission> {
  listByAssignment(schoolId: SchoolId, assignmentId: AssignmentId): Promise<readonly Submission[]>;
  /** A student's one submission for an assignment, if any. */
  findFor(
    schoolId: SchoolId,
    studentId: StudentId,
    assignmentId: AssignmentId,
  ): Promise<Submission | null>;
}

export interface AttachmentRepository extends ScopedRepository<Attachment>, Deletable<Attachment> {
  listByAssignment(schoolId: SchoolId, assignmentId: AssignmentId): Promise<readonly Attachment[]>;
}

export interface StudentLinkRepository extends ScopedRepository<StudentLink> {
  /** The link behind a presented token (hashed); the school is not known until it is found. */
  findByTokenHash(tokenHash: string): Promise<StudentLink | null>;
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly StudentLink[]>;
}

export interface ClassroomConnectionRepository {
  find(schoolId: SchoolId, teacherId: UserId): Promise<ClassroomConnection | null>;
  save(connection: ClassroomConnection): Promise<void>;
  delete(schoolId: SchoolId, teacherId: UserId): Promise<void>;
}

export interface CanvaConnectionRepository {
  find(schoolId: SchoolId, teacherId: UserId): Promise<CanvaConnection | null>;
  save(connection: CanvaConnection): Promise<void>;
  delete(schoolId: SchoolId, teacherId: UserId): Promise<void>;
}

export interface MicrosoftConnectionRepository {
  find(schoolId: SchoolId, teacherId: UserId): Promise<MicrosoftConnection | null>;
  save(connection: MicrosoftConnection): Promise<void>;
  delete(schoolId: SchoolId, teacherId: UserId): Promise<void>;
}

/** One calendar link per teacher: saving another replaces it. */
export interface CalendarFeedRepository {
  /** The link behind a presented token (hashed); the school is not known until it is found. */
  findByTokenHash(tokenHash: string): Promise<CalendarFeed | null>;
  find(schoolId: SchoolId, teacherId: UserId): Promise<CalendarFeed | null>;
  save(feed: CalendarFeed): Promise<void>;
  delete(schoolId: SchoolId, teacherId: UserId): Promise<void>;
}

/** One Forms quiz per assignment: making another replaces it. */
export interface FormsExportRepository {
  find(schoolId: SchoolId, assignmentId: AssignmentId): Promise<FormsExport | null>;
  save(formsExport: FormsExport): Promise<void>;
}

/** Private notes: each teacher sees and deletes only their own. */
export interface StudentNoteRepository {
  save(note: StudentNote): Promise<void>;
  /** Newest first. */
  listFor(
    schoolId: SchoolId,
    studentId: StudentId,
    authorId: UserId,
  ): Promise<readonly StudentNote[]>;
  /** False when there is no such note by this author in the school. */
  delete(schoolId: SchoolId, id: StudentNoteId, authorId: UserId): Promise<boolean>;
}

/**
 * The observation log: each teacher reads, changes and deletes only their own entries, so every
 * lookup asks for the author.
 */
export interface ObservationRepository {
  save(observation: Observation): Promise<void>;
  find(schoolId: SchoolId, id: ObservationId, authorId: UserId): Promise<Observation | null>;
  /** The latest day first, then the latest written. */
  listFor(
    schoolId: SchoolId,
    studentId: StudentId,
    authorId: UserId,
  ): Promise<readonly Observation[]>;
  /** False when there is no such entry by this author in the school. */
  delete(schoolId: SchoolId, id: ObservationId, authorId: UserId): Promise<boolean>;
}

/** Prep batches belong to the teacher who started them. */
export interface PrepBatchRepository {
  save(batch: PrepBatch): Promise<void>;
  find(schoolId: SchoolId, teacherId: UserId, id: PrepBatchId): Promise<PrepBatch | null>;
  /** Newest first, at most `limit`. */
  listForTeacher(
    schoolId: SchoolId,
    teacherId: UserId,
    limit: number,
  ): Promise<readonly PrepBatch[]>;
  /** Batches waiting for the teacher's review. */
  countReady(schoolId: SchoolId, teacherId: UserId): Promise<number>;
  /** False when there is no such batch of this teacher in the school. */
  delete(schoolId: SchoolId, teacherId: UserId, id: PrepBatchId): Promise<boolean>;
}

/** The latest AI insight per teacher and student; saving another replaces it. */
export interface StudentInsightRepository {
  find(schoolId: SchoolId, studentId: StudentId, teacherId: UserId): Promise<StudentInsight | null>;
  save(insight: StudentInsight): Promise<void>;
}

export interface AttendanceSessionRepository extends ScopedRepository<AttendanceSession> {
  findByClassAndDate(
    schoolId: SchoolId,
    classId: ClassId,
    date: LocalDate,
  ): Promise<AttendanceSession | null>;
  /** Oldest first; only the dates within `range` when given. */
  listByClass(
    schoolId: SchoolId,
    classId: ClassId,
    range?: DateRange,
  ): Promise<readonly AttendanceSession[]>;
}

export interface GameRepository
  extends ScopedRepository<Game>, Deletable<Game>, BatchFindable<Game> {
  listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly Game[]>;
  /** The games shared with a class, as its students' links list them. */
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly Game[]>;
}

/** Finished plays by roster students; teacher previews are never saved. */
/** Games set as homework. */
export interface GameHomeworkRepository extends ScopedRepository<GameHomework> {
  /** Newest first. */
  listByGame(schoolId: SchoolId, gameId: GameId): Promise<readonly GameHomework[]>;
  /** Soonest due first. */
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly GameHomework[]>;
  delete(schoolId: SchoolId, id: GameHomeworkId): Promise<void>;
  deleteByGame(schoolId: SchoolId, gameId: GameId): Promise<void>;
}

/** Support plans teachers approved for skill groups. */
/** Each student's supports and interests; a student without one has never had any set. */
export interface StudentProfileRepository
  extends ScopedRepository<StudentProfile>, BatchFindable<StudentProfile> {}

export interface SupportPlanRepository
  extends ScopedRepository<SupportPlan>, BatchFindable<SupportPlan> {
  /** Newest approval first. */
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly SupportPlan[]>;
}

/** Learning differences: approved versions of a game written for areas of need. */
export interface GameVersionRepository
  extends ScopedRepository<GameVersion>, Deletable<GameVersion> {
  /** Oldest approval first. */
  listByGame(schoolId: SchoolId, gameId: GameId): Promise<readonly GameVersion[]>;
}

/** Learning differences: approved versions of an assignment written for areas of need. */
export interface AssignmentVersionRepository
  extends ScopedRepository<AssignmentVersion>, Deletable<AssignmentVersion> {
  /** Oldest approval first. */
  listByAssignment(
    schoolId: SchoolId,
    assignmentId: AssignmentId,
  ): Promise<readonly AssignmentVersion[]>;
}

/** TeacherHubPro 2.0: one family card per standard of a class. */
export interface FamilyCardRepository
  extends ScopedRepository<FamilyCard>, BatchFindable<FamilyCard> {
  findByStandard(
    schoolId: SchoolId,
    classId: ClassId,
    standard: string,
  ): Promise<FamilyCard | null>;
  /** Most recently changed first. */
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly FamilyCard[]>;
}

/** TeacherHubPro 2.0: real-world projects, drafts and assigned. */
export interface ProjectRepository extends ScopedRepository<Project>, Deletable<Project> {
  /** Newest first. */
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly Project[]>;
  /** The project an assignment was made from, if any. */
  findByAssignment(schoolId: SchoolId, assignmentId: AssignmentId): Promise<Project | null>;
}

/** TeacherHubPro 2.0 growth coach: a teacher's own goals. Private to that teacher. */
export interface GrowthGoalRepository extends ScopedRepository<GrowthGoal>, Deletable<GrowthGoal> {
  listByOwner(schoolId: SchoolId, ownerId: UserId): Promise<readonly GrowthGoal[]>;
}

/** A teacher's own lesson reflections, newest first. Private to that teacher. */
export interface ReflectionRepository extends ScopedRepository<Reflection>, Deletable<Reflection> {
  listByOwner(schoolId: SchoolId, ownerId: UserId): Promise<readonly Reflection[]>;
}

/** A teacher's own material reviews, newest first. Private to that teacher. */
export interface MaterialReviewRepository
  extends ScopedRepository<MaterialReview>, Deletable<MaterialReview> {
  listByOwner(schoolId: SchoolId, ownerId: UserId): Promise<readonly MaterialReview[]>;
}

/**
 * How much the growth coach is used, across every school: counts only, for the super admin.
 * Nothing a teacher wrote is ever read through it.
 */
export interface GrowthCoachCounts {
  readonly teachers: number;
  readonly goals: number;
  readonly reflections: number;
  readonly reviews: number;
}

export interface GrowthCoachUsage {
  counts(): Promise<GrowthCoachCounts>;
}

/** TeacherHubPro 2.0 verified impact reports: a school's published reports, newest first. */
export interface ImpactReportRepository
  extends ScopedRepository<ImpactReport>, Deletable<ImpactReport> {
  listBySchool(schoolId: SchoolId): Promise<readonly ImpactReport[]>;
  /** The report a share link opens, by the hash of its token, in any school. */
  findByShareHash(tokenHash: string): Promise<ImpactReport | null>;
  /** Every school's reports, newest first, for the super admin. */
  listAll(limit: number): Promise<readonly ImpactReport[]>;
}

/** TeacherHubPro 2.0 structured pilots: a school's pilots, newest first. */
export interface PilotRepository extends ScopedRepository<Pilot>, Deletable<Pilot> {
  listBySchool(schoolId: SchoolId): Promise<readonly Pilot[]>;
  /** Every school's pilots, newest first, for the super admin. */
  listAll(limit: number): Promise<readonly Pilot[]>;
}

/**
 * TeacherHubPro 2.0 shared library. A school reads its own shares; the only reads across schools
 * are approved shares for every teacher (`findVisible`, `browse`) and the super admin's lists.
 */
export interface SharedResourceRepository
  extends ScopedRepository<SharedResource>, Deletable<SharedResource> {
  /** The share made from a plan, game, rubric or project, if any (one each). */
  findBySource(schoolId: SchoolId, sourceId: string): Promise<SharedResource | null>;
  /** A teacher's own shares, in any status, newest first. */
  listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly SharedResource[]>;
  /** A share a teacher in this school may open: shared with the school, or approved for all. */
  findVisible(schoolId: SchoolId, id: SharedResourceId): Promise<SharedResource | null>;
  /** The shares a teacher in this school may open that match the filter, in order. */
  browse(
    schoolId: SchoolId,
    filter: SharedFilter,
    order: SharedOrder,
    limit: number,
  ): Promise<readonly SharedResource[]>;
  /** Adds one to a share's copies. */
  countCopy(id: SharedResourceId): Promise<void>;
  /** Super admin: any school's share. */
  findAny(id: SharedResourceId): Promise<SharedResource | null>;
  /** Super admin: every school's shares in one status (or all), newest first. */
  listAll(status: SharedStatus | null, limit: number): Promise<readonly SharedResource[]>;
}

/** Teachers' reports on shares, until the super admin acts on them. */
export interface ResourceReportRepository {
  save(report: ResourceReport): Promise<void>;
  hasReported(resourceId: SharedResourceId, reporterId: UserId): Promise<boolean>;
  /** Every open report, newest first. */
  listAll(limit: number): Promise<readonly ResourceReport[]>;
  /** Clears a share's reports once the super admin has hidden it or dismissed them. */
  deleteForResource(resourceId: SharedResourceId): Promise<void>;
}

/** TeacherHubPro 2.0: each class's study helper switch, daily limit and students turned off. */
export interface StudyHelperSettingsRepository {
  find(schoolId: SchoolId, classId: ClassId): Promise<StudyHelperSettings | null>;
  save(settings: StudyHelperSettings): Promise<void>;
}

/** Students' questions to the study helper: a queue the worker answers, and the teacher's log. */
export interface StudyHelperTurnRepository {
  enqueue(turn: StudyHelperTurn): Promise<void>;
  /** Atomically takes the oldest pending question, so no other worker answers it. */
  claimNext(): Promise<StudyHelperTurn | null>;
  answer(id: StudyHelperTurnId, kind: HelperReplyKind, reply: string | null): Promise<void>;
  fail(id: StudyHelperTurnId): Promise<void>;
  /** The student's questions since the given time, oldest first. */
  listForStudent(
    schoolId: SchoolId,
    studentId: StudentId,
    since: Date,
  ): Promise<readonly StudyHelperTurn[]>;
  /** Every question in the class, oldest first. */
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly StudyHelperTurn[]>;
  /** Deletes questions asked before the cutoff; returns how many. */
  deleteBefore(cutoff: Date): Promise<number>;
}

export interface GamePlayRepository extends ScopedRepository<GamePlay> {
  /** Oldest first. */
  listByGame(schoolId: SchoolId, gameId: GameId): Promise<readonly GamePlay[]>;
  deleteByGame(schoolId: SchoolId, gameId: GameId): Promise<void>;
}

export interface SubscriptionRepository extends ScopedRepository<Subscription> {
  listBySchool(schoolId: SchoolId): Promise<readonly Subscription[]>;
  /** Unscoped on purpose: billing webhooks identify a subscription by the provider's id. */
  findByExternalId(externalId: string): Promise<Subscription | null>;
  /**
   * Spends `count` of a running trial's AI uses in one step, refusing (false) when they would
   * pass `limit`, the subscription is not a trial, or it belongs to another school.
   */
  useTrialAi(
    schoolId: SchoolId,
    id: SubscriptionId,
    count: number,
    limit: number,
  ): Promise<boolean>;
}

/** One comment per student and class: saving another replaces it. */
export interface ReportCardCommentRepository extends ScopedRepository<ReportCardComment> {
  findFor(
    schoolId: SchoolId,
    classId: ClassId,
    studentId: StudentId,
  ): Promise<ReportCardComment | null>;
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly ReportCardComment[]>;
  deleteFor(schoolId: SchoolId, classId: ClassId, studentId: StudentId): Promise<void>;
}

export interface LiveSessionRepository
  extends ScopedRepository<LiveSession>, Deletable<LiveSession> {
  /** Unscoped on purpose: a student's device knows only the PIN. Open sessions only. */
  findOpenByPin(pin: string): Promise<LiveSession | null>;
  /** A class's sessions still open, newest first. */
  listOpenByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly LiveSession[]>;
  /** Newest first. */
  listByTeacher(schoolId: SchoolId, teacherId: UserId): Promise<readonly LiveSession[]>;
  listByGame(schoolId: SchoolId, gameId: GameId): Promise<readonly LiveSession[]>;
}

/** The roster students who joined a session. */
export interface LivePlayerRepository extends ScopedRepository<LivePlayer> {
  /** Joined first, first. */
  listBySessions(
    schoolId: SchoolId,
    sessionIds: readonly LiveSessionId[],
  ): Promise<readonly LivePlayer[]>;
  deleteBySession(schoolId: SchoolId, sessionId: LiveSessionId): Promise<void>;
}

/** One answer per player and question: saving a second one fails. */
export interface LiveAnswerRepository {
  save(answer: LiveAnswer): Promise<void>;
  listBySessions(
    schoolId: SchoolId,
    sessionIds: readonly LiveSessionId[],
  ): Promise<readonly LiveAnswer[]>;
  deleteBySession(schoolId: SchoolId, sessionId: LiveSessionId): Promise<void>;
}

export interface LearningPathRepository
  extends ScopedRepository<LearningPath>, Deletable<LearningPath>, BatchFindable<LearningPath> {
  /** Oldest first. */
  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly LearningPath[]>;
  /** Oldest first. */
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly LearningPath[]>;
}

/** Every check a student submitted; retries are kept. */
export interface LessonAttemptRepository {
  save(attempt: LessonAttempt): Promise<void>;
  /** Oldest first. */
  listByPaths(
    schoolId: SchoolId,
    pathIds: readonly LearningPathId[],
  ): Promise<readonly LessonAttempt[]>;
  deleteByPath(schoolId: SchoolId, pathId: LearningPathId): Promise<void>;
}

/** Families' portal links; like student links, only the hash of a token is stored. */
export interface PortalLinkRepository extends ScopedRepository<PortalLink> {
  /** The link behind a presented token (hashed); the school is not known until it is found. */
  findByTokenHash(tokenHash: string): Promise<PortalLink | null>;
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly PortalLink[]>;
}

/** Which trial reminders went out, so none is sent twice. */
export interface TrialReminderRepository {
  sentKinds(subscriptionId: SubscriptionId): Promise<readonly TrialReminderKind[]>;
  /** Records a reminder; recording the same one again changes nothing. */
  record(reminder: {
    readonly subscriptionId: SubscriptionId;
    readonly schoolId: SchoolId;
    readonly kind: TrialReminderKind;
    readonly sentAt: Date;
  }): Promise<void>;
}

/** Unscoped on purpose: the worker looks across schools for trials about to end. */
export interface TrialEndingLookup {
  /** Trialing subscriptions whose trial ends after `from` and by `until`. */
  listTrialsEnding(from: Date, until: Date): Promise<readonly Subscription[]>;
}
