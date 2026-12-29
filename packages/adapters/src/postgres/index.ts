import type { Kysely } from 'kysely';
import type {
  ClassMapRepository,
  StandardsScheduleRepository,
  ObservationRepository,
  AiUsageStats,
  ApprovalLogReader,
  AuditLog,
  BlockedDomainRepository,
  EmailConfirmationRepository,
  RateLimiter,
  UsedTicketRepository,
  ReferralRepository,
  CurriculumGuideRepository,
  SchoolStandardsRepository,
  AnnouncementRepository,
  SchoolEventRepository,
  LunchMenuRepository,
  SchoolDocumentRepository,
  ReturnedFormRepository,
  ConsentRequestRepository,
  ConsentAnswerRepository,
  ProgressReportRepository,
  FamilyMessageRepository,
  AdmissionSettingsRepository,
  ApplicationRepository,
  StudentContactsRepository,
  SchoolDeletionRepository,
  SchoolEraser,
  SampleSchoolEraser,
  SampleSchoolRepository,
  SchoolUsageReport,
  AttachmentRepository,
  CanvaConnectionRepository,
  CalendarFeedRepository,
  LtiCourseRepository,
  LtiNonceRepository,
  LtiPlacementRepository,
  LtiPlatformRepository,
  LtiStudentLinkRepository,
  LtiUserLinkRepository,
  MicrosoftConnectionRepository,
  ClassroomConnectionRepository,
  FormsExportRepository,
  StudentInsightRepository,
  PrepBatchRepository,
  PasswordTokenRepository,
  LeadRepository,
  FollowUpLog,
  EmailOptOuts,
  FollowUpSwitch,
  ChatSessionRepository,
  ChatTurnQueue,
  PlatformStats,
  SchoolDirectory,
  UserDirectory,
  StudentNoteRepository,
  StudentLinkRepository,
  AiGenerationRepository,
  PresentationRepository,
  RubricRepository,
  SubPacketRepository,
  AssignmentRepository,
  AttendanceSessionRepository,
  ClassRepository,
  GameRepository,
  GameHomeworkRepository,
  SupportPlanRepository,
  AssignmentVersionRepository,
  GameVersionRepository,
  StudentProfileRepository,
  FamilyCardRepository,
  StudyHelperSettingsRepository,
  StudyHelperTurnRepository,
  ProjectRepository,
  CourseRepository,
  CourseAttemptRepository,
  CourseAiLedger,
  GrowthGoalRepository,
  ReflectionRepository,
  MaterialReviewRepository,
  GrowthCoachUsage,
  RecordViewLog,
  ImpactReportRepository,
  PilotRepository,
  ResourceReportRepository,
  SharedResourceRepository,
  GamePlayRepository,
  LiveAnswerRepository,
  LessonParticipantRepository,
  LessonResponseRepository,
  LessonSessionRepository,
  LivePlayerRepository,
  LiveSessionRepository,
  LearningPathRepository,
  LessonAttemptRepository,
  PortalLinkRepository,
  TrialEndingLookup,
  TrialReminderRepository,
  AiSpendLedger,
  BusinessBriefRepository,
  BusinessMetrics,
  BusinessHealthRepository,
  GrowthMetrics,
  BlogPlanRepository,
  SeoReportRepository,
  SiteAuditRepository,
  SnippetFixRepository,
  InboxRepository,
  SocialPostRepository,
  OutreachLetterRepository,
  GenerationSourcesRepository,
  SourceCache,
  BlogPostRepository,
  GradeCategoryRepository,
  GradeRepository,
  LessonPlanRepository,
  PlanFolderRepository,
  PlanTemplateRepository,
  ReportCardCommentRepository,
  PasswordCredentialRepository,
  SchoolNames,
  SchoolRepository,
  SemesterRepository,
  SessionRepository,
  StudentRepository,
  SubmissionRepository,
  SubscriptionRepository,
  UserRepository,
} from '@thp/ports';
import {
  PostgresAuditLog,
  PostgresRateLimiter,
  PostgresUsedTicketRepository,
} from './repositories/postgres-hardening.ts';
import { PostgresReferralRepository } from './repositories/postgres-referrals.ts';
import { PostgresCurriculumGuideRepository } from './repositories/postgres-curriculum-guides.ts';
import { PostgresSchoolStandardsRepository } from './repositories/postgres-school-standards.ts';
import {
  PostgresAnnouncementRepository,
  PostgresSchoolEventRepository,
} from './repositories/postgres-school-news.ts';
import { PostgresLunchMenuRepository } from './repositories/postgres-lunch-menu.ts';
import {
  PostgresReturnedFormRepository,
  PostgresSchoolDocumentRepository,
} from './repositories/postgres-school-documents.ts';
import { PostgresFamilyMessageRepository } from './repositories/postgres-family-messages.ts';
import {
  PostgresConsentAnswerRepository,
  PostgresConsentRequestRepository,
} from './repositories/postgres-consents.ts';
import { PostgresProgressReportRepository } from './repositories/postgres-progress-reports.ts';
import {
  PostgresAdmissionSettingsRepository,
  PostgresApplicationRepository,
} from './repositories/postgres-admissions.ts';
import { PostgresStudentContactsRepository } from './repositories/postgres-student-contacts.ts';
import {
  PostgresSchoolDeletionRepository,
  PostgresSchoolEraser,
} from './repositories/postgres-school-deletions.ts';
import { PostgresSchoolUsageReport } from './repositories/postgres-school-usage.ts';
import { PostgresSampleSchoolRepository } from './repositories/postgres-sample-schools.ts';
import { PostgresAssignmentRepository } from './repositories/postgres-assignment-repository.ts';
import { PostgresAttendanceSessionRepository } from './repositories/postgres-attendance-session-repository.ts';
import { PostgresClassRepository } from './repositories/postgres-class-repository.ts';
import { PostgresCalendarFeedRepository } from './repositories/postgres-calendar-feed-repository.ts';
import {
  PostgresLtiCourseRepository,
  PostgresLtiNonceRepository,
  PostgresLtiPlacementRepository,
  PostgresLtiPlatformRepository,
  PostgresLtiStudentLinkRepository,
  PostgresLtiUserLinkRepository,
} from './repositories/postgres-lti-repositories.ts';
import { PostgresGameRepository } from './repositories/postgres-game-repository.ts';
import { PostgresGameHomeworkRepository } from './repositories/postgres-game-homework-repository.ts';
import { PostgresSupportPlanRepository } from './repositories/postgres-support-plan-repository.ts';
import { PostgresAssignmentVersionRepository } from './repositories/postgres-assignment-version-repository.ts';
import { PostgresClassMapRepository } from './repositories/postgres-class-map-repository.ts';
import { PostgresStandardsScheduleRepository } from './repositories/postgres-standards-schedule-repository.ts';
import { PostgresObservationRepository } from './repositories/postgres-observation-repository.ts';
import { PostgresGameVersionRepository } from './repositories/postgres-game-version-repository.ts';
import { PostgresStudentProfileRepository } from './repositories/postgres-student-profile-repository.ts';
import { PostgresFamilyCardRepository } from './repositories/postgres-family-card-repository.ts';
import {
  PostgresStudyHelperSettings,
  PostgresStudyHelperTurns,
} from './repositories/postgres-study-helper.ts';
import {
  PostgresCourseAiLedger,
  PostgresCourseAttemptRepository,
  PostgresCourseRepository,
} from './repositories/postgres-course-repositories.ts';
import { PostgresProjectRepository } from './repositories/postgres-project-repository.ts';
import {
  PostgresGrowthCoachUsage,
  PostgresGrowthGoalRepository,
  PostgresMaterialReviewRepository,
  PostgresReflectionRepository,
} from './repositories/postgres-growth-repositories.ts';
import { PostgresRecordViewLog } from './repositories/postgres-record-view-log.ts';
import { PostgresPilotRepository } from './repositories/postgres-pilot-repository.ts';
import { PostgresImpactReportRepository } from './repositories/postgres-impact-report-repository.ts';
import {
  PostgresResourceReportRepository,
  PostgresSharedResourceRepository,
} from './repositories/postgres-sharing-repositories.ts';
import { PostgresGamePlayRepository } from './repositories/postgres-game-play-repository.ts';
import {
  PostgresLiveAnswerRepository,
  PostgresLivePlayerRepository,
  PostgresLiveSessionRepository,
} from './repositories/postgres-live-repositories.ts';
import {
  PostgresLessonParticipantRepository,
  PostgresLessonResponseRepository,
  PostgresLessonSessionRepository,
} from './repositories/postgres-lesson-repositories.ts';
import {
  PostgresLearningPathRepository,
  PostgresLessonAttemptRepository,
} from './repositories/postgres-learning-repositories.ts';
import {
  PostgresBlogPlanRepository,
  PostgresBlogPostRepository,
} from './repositories/postgres-blog.ts';
import {
  PostgresAiSpendLedger,
  PostgresBusinessBriefRepository,
  PostgresBusinessMetrics,
} from './repositories/postgres-business.ts';
import {
  PostgresBusinessHealthRepository,
  PostgresGrowthMetrics,
} from './repositories/postgres-health.ts';
import { PostgresSeoReportRepository } from './repositories/postgres-seo.ts';
import { PostgresSiteAuditRepository } from './repositories/postgres-site-audits.ts';
import { PostgresSnippetFixRepository } from './repositories/postgres-snippet-fixes.ts';
import { PostgresInboxRepository } from './repositories/postgres-inbox.ts';
import { PostgresSocialPostRepository } from './repositories/postgres-social-posts.ts';
import { PostgresOutreachLetterRepository } from './repositories/postgres-outreach.ts';
import { PostgresSourceStore } from './repositories/postgres-sources.ts';
import {
  PostgresPortalLinkRepository,
  PostgresTrialReminderRepository,
} from './repositories/postgres-portal-repositories.ts';
import { PostgresGradeCategoryRepository } from './repositories/postgres-grade-category-repository.ts';
import { PostgresGradeRepository } from './repositories/postgres-grade-repository.ts';
import { PostgresLessonPlanRepository } from './repositories/postgres-lesson-plan-repository.ts';
import { PostgresPlanFolderRepository } from './repositories/postgres-plan-folder-repository.ts';
import { PostgresPlanTemplateRepository } from './repositories/postgres-plan-template-repository.ts';
import {
  PostgresAttachmentRepository,
  PostgresCanvaConnectionRepository,
  PostgresMicrosoftConnectionRepository,
  PostgresClassroomConnectionRepository,
  PostgresFormsExportRepository,
  PostgresStudentLinkRepository,
} from './repositories/postgres-assignment-repositories.ts';
import {
  PostgresStudentInsightRepository,
  PostgresStudentNoteRepository,
} from './repositories/postgres-student-360-repositories.ts';
import { PostgresPrepBatchRepository } from './repositories/postgres-prep-batch-repository.ts';
import { PostgresRubricRepository } from './repositories/postgres-rubric-repository.ts';
import {
  PostgresPasswordTokenRepository,
  PostgresPlatformStats,
  PostgresSchoolDirectory,
  PostgresUserDirectory,
} from './repositories/postgres-admin-repositories.ts';
import {
  PostgresChat,
  PostgresEmailOptOuts,
  PostgresFollowUpLog,
  PostgresFollowUpSwitch,
  PostgresLeadRepository,
} from './repositories/postgres-marketing-repositories.ts';
import {
  PostgresAiGenerationRepository,
  PostgresPresentationRepository,
  PostgresSubPacketRepository,
} from './repositories/postgres-assistant-repositories.ts';
import { PostgresReportCardCommentRepository } from './repositories/postgres-report-card-comment-repository.ts';
import {
  PostgresSchoolNames,
  PostgresSchoolRepository,
} from './repositories/postgres-school-repository.ts';
import { PostgresSemesterRepository } from './repositories/postgres-semester-repository.ts';
import { PostgresStudentRepository } from './repositories/postgres-student-repository.ts';
import { PostgresSubmissionRepository } from './repositories/postgres-submission-repository.ts';
import { PostgresSubscriptionRepository } from './repositories/postgres-subscription-repository.ts';
import { PostgresUserRepository } from './repositories/postgres-user-repository.ts';
import { PostgresSessionRepository } from './repositories/postgres-session-repository.ts';
import { PostgresPasswordCredentialRepository } from './repositories/postgres-password-credential-repository.ts';
import {
  PostgresAiUsageStats,
  PostgresBlockedDomainRepository,
  PostgresEmailConfirmationRepository,
} from './repositories/postgres-account-protections.ts';
import type { Database } from './schema.ts';

export { createDatabase } from './database.ts';
export { migrateDown, migrateToLatest, type MigrationOutcome } from './migrate.ts';
export type { Database } from './schema.ts';
export { PostgresFileStore } from './repositories/postgres-file-store.ts';
export { PostgresJobQueue } from './repositories/postgres-job-queue.ts';
export { PostgresToolKeyStore } from './repositories/postgres-tool-key-store.ts';

export interface PostgresRepositories {
  readonly rateLimiter: RateLimiter;
  readonly usedTickets: UsedTicketRepository;
  readonly referrals: ReferralRepository;
  readonly curriculumGuides: CurriculumGuideRepository;
  readonly schoolStandards: SchoolStandardsRepository;
  readonly announcements: AnnouncementRepository;
  readonly schoolEvents: SchoolEventRepository;
  readonly lunchMenus: LunchMenuRepository;
  readonly schoolDocuments: SchoolDocumentRepository;
  readonly returnedForms: ReturnedFormRepository;
  readonly consentRequests: ConsentRequestRepository;
  readonly consentAnswers: ConsentAnswerRepository;
  readonly progressReports: ProgressReportRepository;
  readonly familyMessages: FamilyMessageRepository;
  readonly admissionSettings: AdmissionSettingsRepository;
  readonly applications: ApplicationRepository;
  readonly studentContacts: StudentContactsRepository;
  readonly schoolDeletions: SchoolDeletionRepository;
  readonly schoolEraser: SchoolEraser & SampleSchoolEraser;
  readonly sampleSchools: SampleSchoolRepository;
  readonly schoolUsage: SchoolUsageReport;
  readonly auditLog: AuditLog & ApprovalLogReader;
  readonly schools: SchoolRepository;
  readonly schoolNames: SchoolNames;
  readonly users: UserRepository;
  readonly classes: ClassRepository;
  readonly students: StudentRepository;
  readonly semesters: SemesterRepository;
  readonly lessonPlans: LessonPlanRepository;
  readonly planFolders: PlanFolderRepository;
  readonly planTemplates: PlanTemplateRepository;
  readonly generations: AiGenerationRepository;
  readonly presentations: PresentationRepository;
  readonly rubrics: RubricRepository;
  readonly subPackets: SubPacketRepository;
  readonly attachments: AttachmentRepository;
  readonly studentLinks: StudentLinkRepository;
  readonly classroomConnections: ClassroomConnectionRepository;
  readonly canvaConnections: CanvaConnectionRepository;
  readonly calendarFeeds: CalendarFeedRepository;
  readonly ltiPlatforms: LtiPlatformRepository;
  readonly ltiNonces: LtiNonceRepository;
  readonly ltiUserLinks: LtiUserLinkRepository;
  readonly ltiCourses: LtiCourseRepository;
  readonly ltiStudentLinks: LtiStudentLinkRepository;
  readonly ltiPlacements: LtiPlacementRepository;
  readonly microsoftConnections: MicrosoftConnectionRepository;
  readonly formsExports: FormsExportRepository;
  readonly studentNotes: StudentNoteRepository;
  readonly observations: ObservationRepository;
  readonly classMaps: ClassMapRepository;
  readonly standardsSchedules: StandardsScheduleRepository;
  readonly studentInsights: StudentInsightRepository;
  readonly prepBatches: PrepBatchRepository;
  readonly schoolDirectory: SchoolDirectory;
  readonly userDirectory: UserDirectory;
  readonly platformStats: PlatformStats;
  readonly passwordTokens: PasswordTokenRepository;
  readonly leads: LeadRepository;
  readonly followUps: FollowUpLog;
  readonly emailOptOuts: EmailOptOuts;
  readonly followUpSwitch: FollowUpSwitch;
  readonly chatSessions: ChatSessionRepository;
  readonly chatTurns: ChatTurnQueue;
  readonly gradeCategories: GradeCategoryRepository;
  readonly assignments: AssignmentRepository;
  readonly grades: GradeRepository;
  readonly reportCardComments: ReportCardCommentRepository;
  readonly submissions: SubmissionRepository;
  readonly attendanceSessions: AttendanceSessionRepository;
  readonly games: GameRepository;
  readonly gamePlays: GamePlayRepository;
  readonly gameHomework: GameHomeworkRepository;
  readonly supportPlans: SupportPlanRepository;
  readonly assignmentVersions: AssignmentVersionRepository;
  readonly gameVersions: GameVersionRepository;
  readonly studentProfiles: StudentProfileRepository;
  readonly familyCards: FamilyCardRepository;
  readonly studyHelperSettings: StudyHelperSettingsRepository;
  readonly studyHelperTurns: StudyHelperTurnRepository;
  readonly projects: ProjectRepository;
  readonly courses: CourseRepository;
  readonly courseAttempts: CourseAttemptRepository;
  readonly courseAi: CourseAiLedger;
  readonly growthGoals: GrowthGoalRepository;
  readonly reflections: ReflectionRepository;
  readonly materialReviews: MaterialReviewRepository;
  readonly growthCoachUsage: GrowthCoachUsage;
  readonly recordViews: RecordViewLog;
  readonly pilots: PilotRepository;
  readonly impactReports: ImpactReportRepository;
  readonly sharedResources: SharedResourceRepository;
  readonly resourceReports: ResourceReportRepository;
  readonly liveSessions: LiveSessionRepository;
  readonly livePlayers: LivePlayerRepository;
  readonly liveAnswers: LiveAnswerRepository;
  readonly lessonSessions: LessonSessionRepository;
  readonly lessonParticipants: LessonParticipantRepository;
  readonly lessonResponses: LessonResponseRepository;
  readonly learningPaths: LearningPathRepository;
  readonly lessonAttempts: LessonAttemptRepository;
  readonly portalLinks: PortalLinkRepository;
  readonly trialReminders: TrialReminderRepository;
  readonly subscriptions: SubscriptionRepository & TrialEndingLookup;
  readonly sessions: SessionRepository;
  readonly credentials: PasswordCredentialRepository;
  readonly emailConfirmations: EmailConfirmationRepository;
  readonly blockedDomains: BlockedDomainRepository;
  readonly aiUsage: AiUsageStats;
  readonly businessBriefs: BusinessBriefRepository;
  readonly aiSpend: AiSpendLedger;
  readonly businessMetrics: BusinessMetrics;
  readonly businessHealth: BusinessHealthRepository;
  readonly growth: GrowthMetrics;
  readonly blogPosts: BlogPostRepository;
  readonly blogPlans: BlogPlanRepository;
  readonly seoReports: SeoReportRepository;
  readonly siteAudits: SiteAuditRepository;
  readonly snippetFixes: SnippetFixRepository;
  readonly inbox: InboxRepository;
  readonly socialPosts: SocialPostRepository;
  readonly outreachLetters: OutreachLetterRepository;
  readonly sourceStore: GenerationSourcesRepository & SourceCache;
}

/** Every repository on one connection pool; wired in each app's composition root. */
export function createPostgresRepositories(db: Kysely<Database>): PostgresRepositories {
  const chat = new PostgresChat(db);
  return {
    rateLimiter: new PostgresRateLimiter(db),
    usedTickets: new PostgresUsedTicketRepository(db),
    referrals: new PostgresReferralRepository(db),
    curriculumGuides: new PostgresCurriculumGuideRepository(db),
    schoolStandards: new PostgresSchoolStandardsRepository(db),
    announcements: new PostgresAnnouncementRepository(db),
    schoolEvents: new PostgresSchoolEventRepository(db),
    lunchMenus: new PostgresLunchMenuRepository(db),
    schoolDocuments: new PostgresSchoolDocumentRepository(db),
    returnedForms: new PostgresReturnedFormRepository(db),
    consentRequests: new PostgresConsentRequestRepository(db),
    consentAnswers: new PostgresConsentAnswerRepository(db),
    progressReports: new PostgresProgressReportRepository(db),
    familyMessages: new PostgresFamilyMessageRepository(db),
    admissionSettings: new PostgresAdmissionSettingsRepository(db),
    applications: new PostgresApplicationRepository(db),
    studentContacts: new PostgresStudentContactsRepository(db),
    schoolDeletions: new PostgresSchoolDeletionRepository(db),
    schoolEraser: new PostgresSchoolEraser(db),
    sampleSchools: new PostgresSampleSchoolRepository(db),
    schoolUsage: new PostgresSchoolUsageReport(db),
    auditLog: new PostgresAuditLog(db),
    schools: new PostgresSchoolRepository(db),
    schoolNames: new PostgresSchoolNames(db),
    users: new PostgresUserRepository(db),
    classes: new PostgresClassRepository(db),
    students: new PostgresStudentRepository(db),
    semesters: new PostgresSemesterRepository(db),
    lessonPlans: new PostgresLessonPlanRepository(db),
    planFolders: new PostgresPlanFolderRepository(db),
    planTemplates: new PostgresPlanTemplateRepository(db),
    generations: new PostgresAiGenerationRepository(db),
    presentations: new PostgresPresentationRepository(db),
    rubrics: new PostgresRubricRepository(db),
    subPackets: new PostgresSubPacketRepository(db),
    attachments: new PostgresAttachmentRepository(db),
    studentLinks: new PostgresStudentLinkRepository(db),
    classroomConnections: new PostgresClassroomConnectionRepository(db),
    canvaConnections: new PostgresCanvaConnectionRepository(db),
    calendarFeeds: new PostgresCalendarFeedRepository(db),
    ltiPlatforms: new PostgresLtiPlatformRepository(db),
    ltiNonces: new PostgresLtiNonceRepository(db),
    ltiUserLinks: new PostgresLtiUserLinkRepository(db),
    ltiCourses: new PostgresLtiCourseRepository(db),
    ltiStudentLinks: new PostgresLtiStudentLinkRepository(db),
    ltiPlacements: new PostgresLtiPlacementRepository(db),
    microsoftConnections: new PostgresMicrosoftConnectionRepository(db),
    formsExports: new PostgresFormsExportRepository(db),
    studentNotes: new PostgresStudentNoteRepository(db),
    observations: new PostgresObservationRepository(db),
    classMaps: new PostgresClassMapRepository(db),
    standardsSchedules: new PostgresStandardsScheduleRepository(db),
    studentInsights: new PostgresStudentInsightRepository(db),
    prepBatches: new PostgresPrepBatchRepository(db),
    schoolDirectory: new PostgresSchoolDirectory(db),
    userDirectory: new PostgresUserDirectory(db),
    platformStats: new PostgresPlatformStats(db),
    passwordTokens: new PostgresPasswordTokenRepository(db),
    leads: new PostgresLeadRepository(db),
    followUps: new PostgresFollowUpLog(db),
    emailOptOuts: new PostgresEmailOptOuts(db),
    followUpSwitch: new PostgresFollowUpSwitch(db),
    chatSessions: chat,
    chatTurns: chat,
    gradeCategories: new PostgresGradeCategoryRepository(db),
    assignments: new PostgresAssignmentRepository(db),
    grades: new PostgresGradeRepository(db),
    reportCardComments: new PostgresReportCardCommentRepository(db),
    submissions: new PostgresSubmissionRepository(db),
    attendanceSessions: new PostgresAttendanceSessionRepository(db),
    games: new PostgresGameRepository(db),
    gamePlays: new PostgresGamePlayRepository(db),
    gameHomework: new PostgresGameHomeworkRepository(db),
    supportPlans: new PostgresSupportPlanRepository(db),
    assignmentVersions: new PostgresAssignmentVersionRepository(db),
    gameVersions: new PostgresGameVersionRepository(db),
    studentProfiles: new PostgresStudentProfileRepository(db),
    familyCards: new PostgresFamilyCardRepository(db),
    studyHelperSettings: new PostgresStudyHelperSettings(db),
    studyHelperTurns: new PostgresStudyHelperTurns(db),
    projects: new PostgresProjectRepository(db),
    courses: new PostgresCourseRepository(db),
    courseAttempts: new PostgresCourseAttemptRepository(db),
    courseAi: new PostgresCourseAiLedger(db),
    growthGoals: new PostgresGrowthGoalRepository(db),
    reflections: new PostgresReflectionRepository(db),
    materialReviews: new PostgresMaterialReviewRepository(db),
    growthCoachUsage: new PostgresGrowthCoachUsage(db),
    recordViews: new PostgresRecordViewLog(db),
    pilots: new PostgresPilotRepository(db),
    impactReports: new PostgresImpactReportRepository(db),
    sharedResources: new PostgresSharedResourceRepository(db),
    resourceReports: new PostgresResourceReportRepository(db),
    liveSessions: new PostgresLiveSessionRepository(db),
    livePlayers: new PostgresLivePlayerRepository(db),
    liveAnswers: new PostgresLiveAnswerRepository(db),
    lessonSessions: new PostgresLessonSessionRepository(db),
    lessonParticipants: new PostgresLessonParticipantRepository(db),
    lessonResponses: new PostgresLessonResponseRepository(db),
    learningPaths: new PostgresLearningPathRepository(db),
    lessonAttempts: new PostgresLessonAttemptRepository(db),
    portalLinks: new PostgresPortalLinkRepository(db),
    trialReminders: new PostgresTrialReminderRepository(db),
    subscriptions: new PostgresSubscriptionRepository(db),
    sessions: new PostgresSessionRepository(db),
    credentials: new PostgresPasswordCredentialRepository(db),
    emailConfirmations: new PostgresEmailConfirmationRepository(db),
    blockedDomains: new PostgresBlockedDomainRepository(db),
    aiUsage: new PostgresAiUsageStats(db),
    businessBriefs: new PostgresBusinessBriefRepository(db),
    aiSpend: new PostgresAiSpendLedger(db),
    businessMetrics: new PostgresBusinessMetrics(db),
    businessHealth: new PostgresBusinessHealthRepository(db),
    growth: new PostgresGrowthMetrics(db),
    blogPosts: new PostgresBlogPostRepository(db),
    blogPlans: new PostgresBlogPlanRepository(db),
    seoReports: new PostgresSeoReportRepository(db),
    siteAudits: new PostgresSiteAuditRepository(db),
    snippetFixes: new PostgresSnippetFixRepository(db),
    inbox: new PostgresInboxRepository(db),
    socialPosts: new PostgresSocialPostRepository(db),
    outreachLetters: new PostgresOutreachLetterRepository(db),
    sourceStore: new PostgresSourceStore(db),
  };
}
