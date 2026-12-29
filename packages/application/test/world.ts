import { activateSubscription, defaultGameModes, type Email, type SchoolId } from '@thp/domain';
import {
  FakeBillingEvents,
  InMemoryAttendanceSessionRepository,
  FakeCheckoutSessions,
  FakeExplanationWriter,
  FakeMisconceptionWriter,
  FakeStandardsSuggester,
  FakeSupportPlanWriter,
  FakeFamilyCardWriter,
  FakeMessageTranslator,
  InMemoryFamilyCardRepository,
  InMemoryStudyHelperSettings,
  InMemoryStudyHelperTurns,
  InMemoryProjectRepository,
  FakeProjectWriter,
  FakeCourseLessonWriter,
  FakeCourseOutlineWriter,
  FakePictureMaker,
  FakeSourceFinder,
  InMemoryCourseAiLedger,
  InMemoryCourseAttemptRepository,
  InMemoryCourseRepository,
  InMemorySourceStore,
  FakeMaterialReviewer,
  FakeReflectionCoach,
  InMemoryGrowthCoachUsage,
  InMemoryRecordViewLog,
  InMemoryImpactReportRepository,
  InMemoryPilotRepository,
  InMemoryResourceReportRepository,
  InMemorySharedResourceRepository,
  InMemoryGrowthGoalRepository,
  InMemoryMaterialReviewRepository,
  InMemoryReflectionRepository,
  FakeStudyHelperWriter,
  InMemorySupportPlanRepository,
  InMemoryAssignmentVersionRepository,
  InMemoryGameVersionRepository,
  InMemoryObservationRepository,
  InMemoryClassMapRepository,
  InMemoryStandardsScheduleRepository,
  FakeAssignmentAdapter,
  FakeGameAdapter,
  InMemoryStudentProfileRepository,
  FakeGameWriter,
  FakePathWriter,
  FakeMailer,
  fakeMailTemplates,
  InMemoryPortalLinkRepository,
  InMemoryTrialReminderRepository,
  InMemoryLeadRepository,
  InMemoryFollowUpLog,
  InMemoryEmailOptOuts,
  InMemoryFollowUpSwitch,
  InMemoryLearningPathRepository,
  InMemoryLessonAttemptRepository,
  FakeTicketSigner,
  InMemoryLiveAnswerRepository,
  InMemoryLessonParticipantRepository,
  InMemoryLessonResponseRepository,
  InMemoryLessonSessionRepository,
  InMemoryLivePlayerRepository,
  InMemoryLiveSessionRepository,
  InMemoryGameRepository,
  InMemoryGameHomeworkRepository,
  InMemoryGamePlayRepository,
  SequentialSeedSource,
  FakeGoogleIdentity,
  FakePasswordHasher,
  FakeTokenHasher,
  FixedClock,
  InMemoryAssignmentRepository,
  InMemoryFileStore,
  FakePictureCleaner,
  pictureSamples,
  InMemoryJobQueue,
  InMemoryLessonPlanRepository,
  InMemoryPlanFolderRepository,
  InMemoryPlanTemplateRepository,
  InMemoryAiGenerationRepository,
  InMemoryPresentationRepository,
  InMemoryRubricRepository,
  InMemorySubPacketRepository,
  InMemoryAttachmentRepository,
  InMemorySubmissionRepository,
  InMemoryStudentLinkRepository,
  InMemoryClassroomConnectionRepository,
  InMemoryFormsExportRepository,
  InMemoryStudentInsightRepository,
  InMemoryStudentNoteRepository,
  InMemoryPrepBatchRepository,
  InMemoryGradeCategoryRepository,
  InMemoryGradeRepository,
  InMemoryReportCardCommentRepository,
  InMemoryClassRepository,
  InMemoryPasswordCredentialRepository,
  InMemorySchoolRepository,
  InMemorySchoolNames,
  InMemorySemesterRepository,
  InMemorySessionRepository,
  InMemoryStudentRepository,
  InMemorySubscriptionRepository,
  InMemoryUserRepository,
  SequentialIdGenerator,
  SequentialTokenGenerator,
  InMemoryAiUsageStats,
  InMemoryBlockedDomainRepository,
  InMemoryEmailConfirmationRepository,
  InMemoryRateLimiter,
  InMemoryReferralRepository,
  InMemoryCurriculumGuideRepository,
  InMemorySchoolStandardsRepository,
  InMemoryAnnouncementRepository,
  InMemorySchoolEventRepository,
  InMemoryLunchMenuRepository,
  InMemorySchoolDocumentRepository,
  InMemoryReturnedFormRepository,
  InMemoryConsentAnswerRepository,
  InMemoryProgressReportRepository,
  InMemoryConsentRequestRepository,
  InMemoryFamilyMessageRepository,
  InMemoryAdmissionSettingsRepository,
  InMemoryStudentContactsRepository,
  InMemoryApplicationRepository,
  FakeBillingRewards,
  FakeSubscriptionRenewal,
  FakeSchoolEraser,
  InMemorySchoolDeletionRepository,
  InMemorySampleSchoolRepository,
  InMemorySchoolUsageReport,
  InMemoryUsedTicketRepository,
  InMemoryAuditLog,
} from '@thp/testing';
import { ConfirmEmail, SignUp, type SignInBrowser } from '../src/index.ts';

/** A browser with no session cookie and no user agent. */
export const noBrowser: SignInBrowser = { sessionToken: null, userAgent: null };

export const googleProfile = {
  email: 'ana.google@gmail.com' as Email,
  emailVerified: true,
  name: 'Ana Google',
  picture: 'https://lh3.googleusercontent.com/a/ana',
};

/** Every port a use case may need, backed by in-memory fakes. */
export const makeWorld = () => {
  const clock = new FixedClock(new Date('2026-09-01T08:00:00.000Z'));
  const users = new InMemoryUserRepository();
  const jobs = new InMemoryJobQueue(clock, new SequentialIdGenerator('job'));
  const schoolDeletions = new InMemorySchoolDeletionRepository();
  const sampleSchools = new InMemorySampleSchoolRepository();
  const leads = new InMemoryLeadRepository();
  const consentAnswers = new InMemoryConsentAnswerRepository();
  const schools = new InMemorySchoolRepository();
  const growthGoals = new InMemoryGrowthGoalRepository();
  const reflections = new InMemoryReflectionRepository();
  const materialReviews = new InMemoryMaterialReviewRepository();
  return {
    clock,
    ids: new SequentialIdGenerator(),
    jobs,
    emailConfirmations: new InMemoryEmailConfirmationRepository(users),
    blockedDomains: new InMemoryBlockedDomainRepository(),
    aiUsage: new InMemoryAiUsageStats(jobs),
    rateLimiter: new InMemoryRateLimiter(),
    referrals: new InMemoryReferralRepository(),
    curriculumGuides: new InMemoryCurriculumGuideRepository(),
    schoolStandards: new InMemorySchoolStandardsRepository(),
    announcements: new InMemoryAnnouncementRepository(),
    schoolEvents: new InMemorySchoolEventRepository(),
    lunchMenus: new InMemoryLunchMenuRepository(),
    schoolDocuments: new InMemorySchoolDocumentRepository(),
    returnedForms: new InMemoryReturnedFormRepository(),
    consentAnswers,
    progressReports: new InMemoryProgressReportRepository(),
    consentRequests: new InMemoryConsentRequestRepository(consentAnswers),
    familyMessages: new InMemoryFamilyMessageRepository(),
    admissionSettings: new InMemoryAdmissionSettingsRepository(),
    applications: new InMemoryApplicationRepository(),
    studentContacts: new InMemoryStudentContactsRepository(),
    billingRewards: new FakeBillingRewards(),
    subscriptionRenewal: new FakeSubscriptionRenewal(),
    schoolDeletions,
    sampleSchools,
    // The database drops a sample school’s row with its school.
    schoolEraser: new FakeSchoolEraser(schoolDeletions, (schoolId) => {
      sampleSchools.remove(schoolId);
      return Promise.resolve();
    }),
    schoolUsage: new InMemorySchoolUsageReport(),
    usedTickets: new InMemoryUsedTicketRepository(),
    auditLog: new InMemoryAuditLog(),
    lessonPlans: new InMemoryLessonPlanRepository(),
    planFolders: new InMemoryPlanFolderRepository(),
    planTemplates: new InMemoryPlanTemplateRepository(),
    generations: new InMemoryAiGenerationRepository(),
    presentations: new InMemoryPresentationRepository(),
    rubrics: new InMemoryRubricRepository(),
    subPackets: new InMemorySubPacketRepository(),
    attachments: new InMemoryAttachmentRepository(),
    submissions: new InMemorySubmissionRepository(),
    studentLinks: new InMemoryStudentLinkRepository(),
    classroomConnections: new InMemoryClassroomConnectionRepository(),
    formsExports: new InMemoryFormsExportRepository(),
    studentNotes: new InMemoryStudentNoteRepository(),
    studentInsights: new InMemoryStudentInsightRepository(),
    prepBatches: new InMemoryPrepBatchRepository(),
    tokens: new SequentialTokenGenerator(),
    tokenHasher: new FakeTokenHasher(),
    passwordHasher: new FakePasswordHasher(),
    users,
    schools,
    schoolNames: new InMemorySchoolNames(schools, sampleSchools),
    defaultSchoolNames: ['My School', 'Mi escuela'],
    subscriptions: new InMemorySubscriptionRepository(),
    credentials: new InMemoryPasswordCredentialRepository(),
    sessions: new InMemorySessionRepository(),
    classes: new InMemoryClassRepository(),
    students: new InMemoryStudentRepository(),
    semesters: new InMemorySemesterRepository(),
    attendanceSessions: new InMemoryAttendanceSessionRepository(),
    gradeCategories: new InMemoryGradeCategoryRepository(),
    assignments: new InMemoryAssignmentRepository(),
    grades: new InMemoryGradeRepository(),
    reportCardComments: new InMemoryReportCardCommentRepository(),
    games: new InMemoryGameRepository(),
    gamePlays: new InMemoryGamePlayRepository(),
    gameHomework: new InMemoryGameHomeworkRepository(),
    supportPlans: new InMemorySupportPlanRepository(),
    assignmentVersions: new InMemoryAssignmentVersionRepository(),
    assignmentAdapter: new FakeAssignmentAdapter(),
    gameVersions: new InMemoryGameVersionRepository(),
    observations: new InMemoryObservationRepository(),
    classMaps: new InMemoryClassMapRepository(),
    standardsSchedules: new InMemoryStandardsScheduleRepository(),
    gameAdapter: new FakeGameAdapter(),
    studentProfiles: new InMemoryStudentProfileRepository(),
    supportPlanWriter: new FakeSupportPlanWriter(),
    familyCards: new InMemoryFamilyCardRepository(),
    familyCardWriter: new FakeFamilyCardWriter(),
    messageTranslator: new FakeMessageTranslator(),
    studyHelperSettings: new InMemoryStudyHelperSettings(),
    studyHelperTurns: new InMemoryStudyHelperTurns(),
    studyHelper: new FakeStudyHelperWriter(),
    projects: new InMemoryProjectRepository(),
    projectWriter: new FakeProjectWriter(),
    courses: new InMemoryCourseRepository(),
    courseAttempts: new InMemoryCourseAttemptRepository(),
    courseAi: new InMemoryCourseAiLedger(),
    courseOutlineWriter: new FakeCourseOutlineWriter(),
    courseLessonWriter: new FakeCourseLessonWriter(),
    pictureMaker: new FakePictureMaker(),
    sourceStore: new InMemorySourceStore(),
    sourceFinder: new FakeSourceFinder(),
    growthGoals,
    reflections,
    materialReviews,
    growthCoachUsage: new InMemoryGrowthCoachUsage(growthGoals, reflections, materialReviews),
    reflectionCoach: new FakeReflectionCoach(),
    recordViews: new InMemoryRecordViewLog(),
    pilots: new InMemoryPilotRepository(),
    impactReports: new InMemoryImpactReportRepository(),
    sharedResources: new InMemorySharedResourceRepository(),
    resourceReports: new InMemoryResourceReportRepository(),
    materialReviewer: new FakeMaterialReviewer(),
    seeds: new SequentialSeedSource(),
    gameModes: defaultGameModes,
    gameWriter: new FakeGameWriter(),
    explanationWriter: new FakeExplanationWriter(),
    misconceptionWriter: new FakeMisconceptionWriter(),
    standardsSuggester: new FakeStandardsSuggester(),
    liveSessions: new InMemoryLiveSessionRepository(),
    livePlayers: new InMemoryLivePlayerRepository(),
    liveAnswers: new InMemoryLiveAnswerRepository(),
    lessonSessions: new InMemoryLessonSessionRepository(),
    lessonParticipants: new InMemoryLessonParticipantRepository(),
    lessonResponses: new InMemoryLessonResponseRepository(),
    ticketSigner: new FakeTicketSigner(),
    learningPaths: new InMemoryLearningPathRepository(),
    lessonAttempts: new InMemoryLessonAttemptRepository(),
    pathWriter: new FakePathWriter(),
    portalLinks: new InMemoryPortalLinkRepository(),
    trialReminders: new InMemoryTrialReminderRepository(),
    leads,
    followUps: new InMemoryFollowUpLog(leads),
    emailOptOuts: new InMemoryEmailOptOuts(),
    followUpSwitch: new InMemoryFollowUpSwitch(),
    mailer: new FakeMailer(),
    mailTemplates: fakeMailTemplates,
    files: new InMemoryFileStore(),
    pictureCleaner: new FakePictureCleaner(pictureSamples),
    google: new FakeGoogleIdentity({
      'good-code': googleProfile,
      'unverified-code': {
        ...googleProfile,
        email: 'new@gmail.com' as Email,
        emailVerified: false,
      },
    }),
    checkout: new FakeCheckoutSessions(),
    billingEvents: new FakeBillingEvents(),
    appUrl: 'https://app.teacherhub.test',
  };
};

export type World = ReturnType<typeof makeWorld>;

export const password = 'correct horse battery';

export const signUpInput = (email = 'ana@school.edu', userAgent: string | null = null) => ({
  name: 'Ana López',
  email,
  password,
  language: 'es',
  defaultSchoolName: 'Mi escuela',
  adult: true,
  userAgent,
});

/** The secret of the newest emailed link to an address (it follows the link's #). */
export function emailedToken(world: World, email: string): string {
  const mail = [...world.mailer.outbox].reverse().find((m) => m.to === email);
  const token = /#([^\s"]+)/u.exec(mail?.text ?? '')?.[1];
  if (token === undefined) throw new Error(`no link for ${email}`);
  return token;
}

/** A teacher who has just signed up with email and password, before confirming their email. */
export async function signedUpUnconfirmed(world: World, email?: string, userAgent?: string) {
  const result = await new SignUp(world).execute(signUpInput(email, userAgent));
  if (!result.ok) throw new Error(`sign-up failed: ${JSON.stringify(result.error)}`);
  return result.value;
}

/**
 * A teacher who has signed up and confirmed their email from the emailed link. The confirmation
 * email is read and taken out of the outbox, so tests see only the mail they cause.
 */
export async function signedUp(world: World, email?: string, userAgent?: string) {
  const account = await signedUpUnconfirmed(world, email, userAgent);
  const confirmed = await new ConfirmEmail(world).execute({
    token: emailedToken(world, account.user.email),
  });
  if (!confirmed.ok) throw new Error(`confirmation failed: ${JSON.stringify(confirmed.error)}`);
  const read = world.mailer.outbox.findLastIndex((m) => m.to === account.user.email);
  world.mailer.outbox.splice(read, 1);
  return { ...account, user: confirmed.value };
}

const day = 24 * 60 * 60 * 1000;

export const advanceDays = (world: World, days: number): void => {
  world.clock.advanceBy(days * day);
};

/** The school pays for a month from now, so it stays open after its 7-day trial. */
export async function paidFor(world: World, schoolId: SchoolId): Promise<void> {
  const [subscription] = await world.subscriptions.listBySchool(schoolId);
  if (subscription === undefined) throw new Error('no subscription');
  const paid = activateSubscription(subscription, {
    currentPeriodEnd: new Date(world.clock.now().getTime() + 31 * 24 * 60 * 60 * 1000),
  });
  if (!paid.ok) throw new Error(JSON.stringify(paid.error));
  await world.subscriptions.save(paid.value);
}
