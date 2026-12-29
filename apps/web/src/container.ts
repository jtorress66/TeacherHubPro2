import { createHash } from 'node:crypto';
import {
  CanvaConnectAuthorization,
  CanvaConnectDesigns,
  DocxDocumentWriter,
  JsZipWriter,
  MetadataPictureCleaner,
  LocalCanvaAuthorization,
  LocalCanvaDesigns,
  LocalMicrosoftAuthorization,
  LocalOneDriveFiles,
  LocalTeams,
  MicrosoftIdentityAuthorization,
  OneDriveGraphFiles,
  TeamsGraph,
  PptxPresentationWriter,
  LocalMailer,
  loggedMailer,
  ResendMailer,
  ResendWebhookVerifier,
  AesGcmCipher,
  CryptoSeedSource,
  HmacTicketSigner,
  GoogleClassroom,
  GoogleClassroomAuthorization,
  GoogleDriveApi,
  GoogleFormsApi,
  LocalClassroom,
  LocalDrive,
  LocalSlides,
  GoogleSlidesApi,
  LocalForms,
  LocalClassroomAuthorization,
  createDatabase,
  createPostgresRepositories,
  createStripeClient,
  GoogleOAuthIdentity,
  issueLocalGoogleCode,
  LocalBillingEvents,
  LocalBillingRewards,
  LocalBillingPortal,
  LocalSubscriptionRenewal,
  LocalCheckoutSessions,
  LocalCheckoutSimulator,
  LocalGoogleIdentity,
  NodeRandomTokenGenerator,
  PostgresJobQueue,
  PdfLibReportCardRenderer,
  PostgresFileStore,
  ScryptPasswordHasher,
  Sha256TokenHasher,
  StripeBillingEvents,
  StripeBillingRewards,
  StripeBillingPortal,
  StripeSubscriptionRenewal,
  StripeCheckoutSessions,
  SystemClock,
  UuidIdGenerator,
  HttpLtiMembershipsClient,
  JoseLtiTokenVerifier,
  LocalLtiPlatform,
  localLtiSealKey,
  PostgresToolKeyStore,
  remoteKeySet,
} from '@thp/adapters';
import {
  CreateGame,
  StartLiveSession,
  ListLiveSessions,
  OpenLiveHost,
  DeleteLiveSession,
  GetLiveInsights,
  GetLiveTypedAnswers,
  FindLiveSessionByPin,
  JoinLiveSession,
  FindClassLive,
  JoinClassLive,
  StartSelfPacedRound,
  FinishSelfPacedRound,
  FinishLivePractice,
  StartLivePractice,
  VerifyLiveTicket,
  StartLessonSession,
  OpenLessonHost,
  ListLessonSessions,
  DeleteLessonSession,
  GetLessonResults,
  GetLessonMisconceptions,
  RequestLessonMisconceptions,
  FindLessonByPin,
  JoinLessonSession,
  IssuePortalLink,
  EmailPortalLink,
  ListPortalLinks,
  RevokePortalLink,
  OpenFamilyPortal,
  RequestLearningPath,
  RequestSkillPaths,
  SuggestSkillPaths,
  GetClassLearning,
  GetLearningPath,
  UpdateLearningPath,
  AssignLearningPath,
  ArchiveLearningPath,
  DeleteLearningPath,
  GetStudentLearning,
  ListStudentPaths,
  OpenLearnerLesson,
  SubmitLessonCheck,
  UpdateGame,
  DuplicateGame,
  AddItemsFromGame,
  GetGamePicture,
  ListPlannedStandards,
  GetLiveGamePicture,
  GetStudentGamePicture,
  UploadGamePicture,
  ListGames,
  GetGame,
  DeleteGame,
  RequestGameDraft,
  GetGameDraft,
  RequestGameExplanations,
  GetExplanationsDraft,
  SaveGameGrading,
  AssignGameHomework,
  CloseGameHomework,
  ReopenGameHomework,
  DeleteGameHomework,
  ListGameHomework,
  GetHomeworkProgress,
  StartGameRound,
  FinishGameRound,
  StartPreviewRound,
  FinishPreviewRound,
  GetGameLeaderboard,
  GetGameResults,
  ConfirmGameGrades,
  SaveQuestions,
  SaveInstructions,
  UploadAttachment,
  DeleteAttachment,
  ListAttachments,
  GetAttachmentFile,
  RequestPdfImport,
  GetImportedTest,
  IssueLinks,
  ListLinks,
  RevokeLink,
  ReissueLink,
  OpenStudentLink,
  GetStudentAssignment,
  SubmitAnswers,
  GetStudentAttachment,
  ListSubmissions,
  GetAssignmentOverview,
  GetAssignmentStandards,
  GetSchoolStandardsCoverage,
  GetStandardsCoverage,
  RequestAiGrading,
  ConfirmGrade,
  GradeByHand,
  StartClassroomConnect,
  FinishClassroomConnect,
  DisconnectClassroom,
  ListClassroomCourses,
  ImportClassroomRoster,
  ShareAssignment,
  PostWordToClassroom,
  SendPresentationToClassroom,
  MakeCalendarLink,
  TurnOffCalendarLink,
  GetCalendarLinkStatus,
  ReadCalendarFeed,
  RegisterLtiPlatform,
  ListLtiPlatforms,
  RemoveLtiPlatform,
  LtiSetUpForSchool,
  StartLtiLogin,
  CompleteLtiLaunch,
  DescribeLtiLink,
  LinkLtiAccount,
  ListLtiCourses,
  ImportLtiRoster,
  ListPlaceableContent,
  PlaceLtiContent,
  ListLtiGradeTargets,
  StartLtiGradeSend,
  StartCanvaConnect,
  FinishCanvaConnect,
  DisconnectCanva,
  CanvaConnected,
  SendPresentationToCanva,
  SendGenerationToCanva,
  StartMicrosoftConnect,
  FinishMicrosoftConnect,
  ExplainMicrosoftRefusal,
  DisconnectMicrosoft,
  MicrosoftConnected,
  TeamsAllowed,
  ListTeamsClasses,
  ImportTeamsRoster,
  ShareAssignmentToTeams,
  PostWordToTeams,
  SavePresentationToOneDrive,
  SaveGenerationToOneDrive,
  DownloadPresentationFile,
  StartChat,
  SendChatMessage,
  GetChat,
  CaptureLead,
  GetFollowUpSwitch,
  ListLeads,
  SetFollowUpSwitch,
  UnsubscribeFromFollowUps,
  UpdateLeadStatus,
  Throttle,
  CopyStudents,
  RecordActivity,
  ListActivity,
  ListApprovals,
  SetUpFirstSuperAdmin,
  RequestPasswordReset,
  SetPassword,
  SetAssignmentStandards,
  ListAssignmentSummaries,
  TagQuestionStandards,
  RequestStandardSuggestions,
  GetStandardSuggestions,
  RequestAdaptation,
  GetAdaptationDraft,
  ApproveAdaptation,
  ListAssignmentVersions,
  DeleteAssignmentVersion,
  RequestGameAdaptation,
  GetGameAdaptationDraft,
  ApproveGameAdaptation,
  ListGameVersions,
  DeleteGameVersion,
  ApproveStandardSuggestions,
  ConfirmEmail,
  ResendEmailConfirmation,
  SuspendUser,
  ReinstateUser,
  BlockDomain,
  UnblockDomain,
  ListBlockedDomains,
  SendPasswordLink,
  ListSchoolUsers,
  ChangeUserRole,
  TransferClasses,
  GetPlatformOverview,
  GetBusinessAssistant,
  RequestBusinessBrief,
  GetSeoOverview,
  RequestSeoRefresh,
  GetBusinessHealth,
  RemoveFixedCost,
  RequestHealthRefresh,
  SaveFixedCost,
  RequestSiteAudit,
  ApplySnippetFix,
  AcceptInboundEmail,
  DismissInboxMessage,
  ListInbox,
  ListSocialPosts,
  RequestSocialPosts,
  DecideSocialPost,
  DismissOutreachLetter,
  GetGenerationSources,
  RequestGenerationSources,
  ListLeadOutreach,
  RequestOutreachLetter,
  SendOutreachLetter,
  SendInboxReply,
  DismissSnippetFix,
  ListSnippetFixes,
  RequestSnippetFixes,
  CreateBlogPost,
  DeleteBlogPost,
  GetBlogCover,
  GetBrandedCover,
  GetBlogPlan,
  SaveBlogPlan,
  RequestBlogFill,
  ScheduleBlogPost,
  UnscheduleBlogPost,
  GetBlogPostForEditor,
  GetPublishedPost,
  ListBlogPostsForEditors,
  ListPublishedPosts,
  SaveBlogPost,
  SetBlogPublished,
  UploadBlogCover,
  RemoveBlogCover,
  StartBlogDraft,
  StartBlogTopics,
  StartBlogTranslation,
  ListSchools,
  CreateSchool,
  UpdateSchool,
  DeleteSchool,
  ListSchoolClasses,
  GetSchoolTrial,
  EndSchoolTrial,
  EraseEndedSchool,
  ExtendSchoolTrial,
  SetSchoolPreview,
  ListAllUsers,
  CreateUser,
  UpdateUser,
  DeleteUser,
  ImportTeachers,
  ImportSchoolStudents,
  GetCommandCenter,
  GetStudent360,
  GetStudentSkills,
  GetClassSkills,
  RequestSupportPlan,
  GetSupportPlanDraft,
  ApproveSupportPlan,
  ListSupportPlans,
  RequestFamilyCard,
  AskStudyHelper,
  RequestProject,
  ListClassProjects,
  ListGrowth,
  ListRecordViews,
  ListSchoolNames,
  GetPilots,
  GetPilot,
  CreatePilot,
  FinishPilot,
  SetPilotLesson,
  DeletePilot,
  ListAllPilots,
  GetImpactReports,
  PreviewImpactReport,
  PublishImpactReport,
  GetImpactReport,
  SetImpactSummary,
  SetImpactInTotals,
  ShareImpactReport,
  StopSharingImpactReport,
  ViewSharedImpactReport,
  DeleteImpactReport,
  ListAllImpactReports,
  PrepareShare,
  ShareResource,
  StopSharing,
  BrowseLibrary,
  GetSharedResource,
  CopySharedResource,
  ReportSharedResource,
  GetAdminLibrary,
  ModerateShare,
  CreateGoal,
  SetGoalStatus,
  DeleteGoal,
  WriteReflection,
  RetryCoaching,
  SetIdea,
  DeleteReflection,
  RequestMaterialReview,
  DeleteMaterialReview,
  GetGrowthUsage,
  GetProject,
  ListCourses,
  CreateCourse,
  GetCourse,
  UpdateCourseDetails,
  ChangeCourseOutline,
  ShareCourse,
  CopyCourse,
  DeleteCourse,
  UploadCoursePicture,
  GetCoursePicture,
  GetCourseLesson,
  UpdateCourseLesson,
  SetCourseLessonReady,
  AddCourseSource,
  RemoveCourseSource,
  RequestCourseOutline,
  RequestCourseLesson,
  RequestCoursePicture,
  RequestCourseSources,
  GetCourseProgress,
  ListStudentCourses,
  OpenStudentCourse,
  OpenStudentCourseLesson,
  FinishCourseLesson,
  GetStudentCoursePicture,
  OpenStudentCourseSlides,
  UpdateProject,
  AssignProject,
  DeleteProject,
  GetStudentProject,
  GetClassStudyHelper,
  OpenStudyHelper,
  SaveStudyHelperSettings,
  SetStudentStudyHelper,
  GetFamilyCard,
  ListFamilyCards,
  UpdateFamilyCard,
  RequestFamilyCardTranslations,
  ShareFamilyCard,
  StopSharingFamilyCard,
  LinkFollowUpCheck,
  RecordSupportOutcome,
  GetTimeSaved,
  GetLearningProfile,
  SetStudentSupports,
  ShareSupports,
  GetStudentTools,
  ChooseClassMap,
  ChooseEarlierSkill,
  GetStandardsSchedule,
  ListStandardsSchedules,
  SaveStandardsSchedule,
  GetClassMap,
  GetSchoolMaps,
  MarkStandardTaught,
  GetObservations,
  SaveObservation,
  DeleteObservation,
  SetSpokenAnswers,
  ListClassSupports,
  GetClassroomIntelligence,
  GetStudentContacts,
  SaveStudentContacts,
  ClassPickupList,
  AddStudentNote,
  DeleteStudentNote,
  RequestStudentInsight,
  StartPrepBatch,
  ResumePrepBatch,
  GetPrepBatch,
  ListPrepBatches,
  CountReadyPrepBatches,
  UpdatePrepSelection,
  PublishPrepBatch,
  RequestEmailTranslations,
  DeletePrepBatch,
  MakeFormsQuiz,
  FindFormsQuiz,
  CreatePresentation,
  CreateRubric,
  DeleteRubric,
  GetRubric,
  ListRubrics,
  RequestRubricDraft,
  UpdateRubric,
  DeleteGeneration,
  DeletePresentation,
  GetGeneration,
  GetPresentation,
  GetSpeechClip,
  GetSubPacket,
  ListGenerations,
  ListPresentations,
  RequestGeneration,
  RequestPresentationDraft,
  RequestSpeech,
  SaveSubPacket,
  UpdatePresentation,
  SetPresentationStandards,
  CreateFolder,
  CreatePlan,
  DeleteFolder,
  DeletePlan,
  DeleteTemplate,
  DuplicatePlan,
  GetDraftedPlan,
  GetJob,
  GetPlan,
  ListFolders,
  ListPlans,
  ListTemplates,
  MovePlan,
  RequestLessonPlanDraft,
  SaveAsTemplate,
  StartFromTemplate,
  UpdateFolder,
  UpdatePlan,
  AddGradeCategory,
  AddStandardCategories,
  AddStudent,
  ArchiveClass,
  CreateSampleClass,
  RemoveSampleClass,
  CreateAssignment,
  DeleteAssignment,
  DeleteGradeCategory,
  GetGradebook,
  GetGradebookReport,
  GetGradeEntry,
  GetReportCards,
  GetSchoolLogo,
  ReadFamilySchoolLogo,
  ListAssignments,
  ListGradeCategories,
  RemoveSchoolLogo,
  SaveGrades,
  SaveReportCardComment,
  UpdateAssignment,
  UpdateGradeCategory,
  UploadSchoolLogo,
  AuthenticateSession,
  CreateClass,
  CreateSemester,
  DeleteSemester,
  DeleteStudent,
  DismissOnboarding,
  GetAttendanceOverview,
  GetAttendanceReport,
  GetAttendanceSheet,
  GetClass,
  GetOnboarding,
  ListAttendanceDays,
  ReopenAttendance,
  SaveAttendance,
  SubmitAttendance,
  HandleBillingWebhook,
  GetInvitePage,
  ExportSchoolData,
  GetSchoolOverview,
  GetSchoolLearning,
  ListCurriculumGuides,
  GetSchoolStandards,
  CheckSchoolStandards,
  SaveSchoolStandards,
  RemoveSchoolStandards,
  GetStandardsBook,
  PostAnnouncement,
  DeleteAnnouncement,
  ListAnnouncements,
  AddSchoolEvent,
  DeleteSchoolEvent,
  ListSchoolEvents,
  ReadFamilyCalendar,
  GetLunchWeek,
  SaveLunchWeek,
  CopyLastLunchWeek,
  UploadLunchMenuPdf,
  RemoveLunchMenuPdf,
  ReadLunchMenuPdf,
  ReadFamilyLunchPdf,
  PostSchoolDocument,
  DeleteSchoolDocument,
  ListSchoolDocuments,
  OpenSchoolDocument,
  GetDocumentReturns,
  ReviewReturnedForm,
  OpenReturnedForm,
  CountReturnsToReview,
  ReadFamilyDocument,
  UploadReturnedForm,
  PostConsentRequest,
  DeleteConsentRequest,
  ListConsentRequests,
  SetConsentRules,
  GetConsentAnswers,
  GetConsentOverview,
  RemindConsentFamilies,
  AnswerConsent,
  GetProgressBatch,
  ListProgressBatches,
  RemindProgressFamilies,
  SendProgressReports,
  SignProgressReport,
  SendFamilyMessage,
  ReadFamilyMessages,
  ListFamilyConversations,
  GetFamilyConversation,
  ReplyToFamily,
  CountUnreadFamilyMessages,
  GetAdmissionSetup,
  SaveAdmissionSettings,
  NewApplicationLink,
  OpenApplicationForm,
  ReadApplicationSchoolLogo,
  SubmitApplication,
  ListApplications,
  GetApplication,
  UpdateApplication,
  EnrollApplicant,
  DeleteApplication,
  ListEnrollmentClasses,
  CountNewApplications,
  RemoveCurriculumGuide,
  UploadCurriculumGuide,
  SetSchoolFeatures,
  CancelSchoolDeletion,
  GetSchoolDeletion,
  RequestSchoolDeletion,
  ImportStudents,
  ListClasses,
  ListSemesters,
  ListStudents,
  RestoreClass,
  SetActiveSemester,
  UpdateClass,
  UpdateSemester,
  UpdateStudent,
  defaultOnboardingItems,
  LogIn,
  ConfirmSignIn,
  DescribeSignInConfirmation,
  ResumeSignIn,
  LogOut,
  SignInWithGoogle,
  SignUp,
  SkipUndeliverableMail,
  StartSampleSchool,
  GetSampleSchool,
  StartCheckout,
  OpenBillingPortal,
  UpdateProfile,
  UpdateSchoolDetails,
  NameSchool,
} from '@thp/application';
import type {
  SentMailbox,
  BillingEvents,
  BillingRewards,
  SubscriptionRenewal,
  BillingPortal,
  CheckoutSessions,
  GoogleIdentity,
  GoogleProfile,
  RandomTokenGenerator,
  ReportCardRenderer,
  TeamsAssignments,
  TeamsClasses,
  ToolKeyStore,
  ZipWriter,
} from '@thp/ports';
import {
  parseWebConfig,
  type BillingConfig,
  type CanvaConfig,
  type MicrosoftConfig,
  type LtiConfig,
  type ClassroomConfig,
  type GoogleConfig,
  type WebConfig,
} from './server/config.ts';
import { loggedCoursework, loggedSlides, loggedDrive } from './server/google-failure-log.ts';
import { createTranslator, locales, emailTemplates } from '@thp/i18n';
import { defaultGameModes, localDateIn, type LocalDate } from '@thp/domain';

export interface CanvaFeature {
  readonly startConnect: StartCanvaConnect;
  readonly finishConnect: FinishCanvaConnect;
  readonly disconnect: DisconnectCanva;
  readonly connected: CanvaConnected;
  readonly sendPresentation: SendPresentationToCanva;
  readonly sendGeneration: SendGenerationToCanva;
}

export interface MicrosoftFeature {
  readonly startConnect: StartMicrosoftConnect;
  readonly finishConnect: FinishMicrosoftConnect;
  readonly explainRefusal: ExplainMicrosoftRefusal;
  readonly disconnect: DisconnectMicrosoft;
  readonly connected: MicrosoftConnected;
  readonly savePresentation: SavePresentationToOneDrive;
  readonly saveGeneration: SaveGenerationToOneDrive;
}

/** LTI 1.3: schools' course systems (Canvas, Schoology, Moodle, Brightspace) launch TeacherHubPro. */
export interface LtiFeature {
  readonly register: RegisterLtiPlatform;
  readonly list: ListLtiPlatforms;
  readonly remove: RemoveLtiPlatform;
  readonly setUpForSchool: LtiSetUpForSchool;
  readonly startLogin: StartLtiLogin;
  readonly completeLaunch: CompleteLtiLaunch;
  readonly describeLink: DescribeLtiLink;
  readonly link: LinkLtiAccount;
  /** The courses a teacher opened TeacherHubPro from, and importing their class lists. */
  readonly listCourses: ListLtiCourses;
  readonly importRoster: ImportLtiRoster;
  /** Deep Linking: what a teacher may add to a course, and adding it. */
  readonly listPlaceable: ListPlaceableContent;
  readonly place: PlaceLtiContent;
  /** Grades: the courses an assignment can send its grades to, and starting a send (a job). */
  readonly gradeTargets: ListLtiGradeTargets;
  readonly sendGrades: StartLtiGradeSend;
  /** TeacherHubPro's public signing keys, for course systems. */
  readonly toolKeys: ToolKeyStore;
  /** The pretend course system (LTI_PROVIDER=local only); null otherwise. */
  readonly testLms: LocalLtiPlatform | null;
}

/** Microsoft Teams (school accounts): rosters and assignments, through the Microsoft connection. */
export interface TeamsFeature {
  readonly allowed: TeamsAllowed;
  readonly listClasses: ListTeamsClasses;
  readonly importRoster: ImportTeamsRoster;
  readonly shareAssignment: ShareAssignmentToTeams;
  readonly postWord: PostWordToTeams;
}

export interface AppContainer {
  readonly appUrl: string;
  /** The realtime server's address, for the live game pages. */
  readonly realtimeUrl: string;
  readonly startLiveSession: StartLiveSession;
  readonly listLiveSessions: ListLiveSessions;
  readonly openLiveHost: OpenLiveHost;
  readonly deleteLiveSession: DeleteLiveSession;
  readonly getLiveInsights: GetLiveInsights;
  readonly getLiveTypedAnswers: GetLiveTypedAnswers;
  readonly findLiveSessionByPin: FindLiveSessionByPin;
  readonly joinLiveSession: JoinLiveSession;
  readonly findClassLive: FindClassLive;
  readonly joinClassLive: JoinClassLive;
  readonly verifyLiveTicket: VerifyLiveTicket;
  readonly startLessonSession: StartLessonSession;
  readonly openLessonHost: OpenLessonHost;
  readonly listLessonSessions: ListLessonSessions;
  readonly deleteLessonSession: DeleteLessonSession;
  readonly getLessonResults: GetLessonResults;
  readonly requestLessonMisconceptions: RequestLessonMisconceptions;
  readonly getLessonMisconceptions: GetLessonMisconceptions;
  readonly findLessonByPin: FindLessonByPin;
  readonly joinLessonSession: JoinLessonSession;
  readonly startSelfPacedRound: StartSelfPacedRound;
  readonly finishSelfPacedRound: FinishSelfPacedRound;
  readonly startLivePractice: StartLivePractice;
  readonly finishLivePractice: FinishLivePractice;
  readonly issuePortalLink: IssuePortalLink;
  readonly emailPortalLink: EmailPortalLink;
  readonly listPortalLinks: ListPortalLinks;
  readonly revokePortalLink: RevokePortalLink;
  readonly openFamilyPortal: OpenFamilyPortal;
  /** Whether email reaches people (no until Resend is set up in production). */
  readonly mailDelivers: boolean;
  /** The stand-in's mailbox, outside production only. */
  readonly sentMailbox: SentMailbox | null;
  readonly requestLearningPath: RequestLearningPath;
  readonly suggestSkillPaths: SuggestSkillPaths;
  readonly requestSkillPaths: RequestSkillPaths;
  readonly getClassLearning: GetClassLearning;
  readonly getLearningPath: GetLearningPath;
  readonly updateLearningPath: UpdateLearningPath;
  readonly assignLearningPath: AssignLearningPath;
  readonly archiveLearningPath: ArchiveLearningPath;
  readonly deleteLearningPath: DeleteLearningPath;
  readonly getStudentLearning: GetStudentLearning;
  readonly listStudentPaths: ListStudentPaths;
  readonly openLearnerLesson: OpenLearnerLesson;
  readonly submitLessonCheck: SubmitLessonCheck;
  readonly requestGeneration: RequestGeneration;
  readonly listGenerations: ListGenerations;
  readonly getGeneration: GetGeneration;
  readonly deleteGeneration: DeleteGeneration;
  readonly requestPresentationDraft: RequestPresentationDraft;
  readonly createPresentation: CreatePresentation;
  readonly listPresentations: ListPresentations;
  readonly getPresentation: GetPresentation;
  readonly updatePresentation: UpdatePresentation;
  readonly setPresentationStandards: SetPresentationStandards;
  readonly deletePresentation: DeletePresentation;
  readonly requestRubricDraft: RequestRubricDraft;
  readonly createRubric: CreateRubric;
  readonly listRubrics: ListRubrics;
  readonly getRubric: GetRubric;
  readonly updateRubric: UpdateRubric;
  readonly deleteRubric: DeleteRubric;
  readonly requestSpeech: RequestSpeech;
  readonly saveQuestions: SaveQuestions;
  readonly saveInstructions: SaveInstructions;
  readonly uploadAttachment: UploadAttachment;
  readonly deleteAttachment: DeleteAttachment;
  readonly listAttachments: ListAttachments;
  readonly getAttachmentFile: GetAttachmentFile;
  readonly requestPdfImport: RequestPdfImport;
  readonly getImportedTest: GetImportedTest;
  readonly issueLinks: IssueLinks;
  readonly listLinks: ListLinks;
  readonly revokeLink: RevokeLink;
  readonly reissueLink: ReissueLink;
  readonly openStudentLink: OpenStudentLink;
  readonly getStudentAssignment: GetStudentAssignment;
  readonly submitAnswers: SubmitAnswers;
  readonly getStudentAttachment: GetStudentAttachment;
  readonly listSubmissions: ListSubmissions;
  readonly getAssignmentOverview: GetAssignmentOverview;
  readonly getAssignmentStandards: GetAssignmentStandards;
  readonly setAssignmentStandards: SetAssignmentStandards;
  readonly listAssignmentSummaries: ListAssignmentSummaries;
  readonly tagQuestionStandards: TagQuestionStandards;
  readonly requestStandardSuggestions: RequestStandardSuggestions;
  readonly getStandardSuggestions: GetStandardSuggestions;
  readonly approveStandardSuggestions: ApproveStandardSuggestions;
  readonly requestAdaptation: RequestAdaptation;
  readonly getAdaptationDraft: GetAdaptationDraft;
  readonly approveAdaptation: ApproveAdaptation;
  readonly listAssignmentVersions: ListAssignmentVersions;
  readonly deleteAssignmentVersion: DeleteAssignmentVersion;
  readonly requestGameAdaptation: RequestGameAdaptation;
  readonly getGameAdaptationDraft: GetGameAdaptationDraft;
  readonly approveGameAdaptation: ApproveGameAdaptation;
  readonly listGameVersions: ListGameVersions;
  readonly deleteGameVersion: DeleteGameVersion;
  readonly getStandardsCoverage: GetStandardsCoverage;
  readonly getSchoolStandardsCoverage: GetSchoolStandardsCoverage;
  readonly requestAiGrading: RequestAiGrading;
  readonly confirmGrade: ConfirmGrade;
  readonly gradeByHand: GradeByHand;
  readonly startClassroomConnect: StartClassroomConnect;
  readonly finishClassroomConnect: FinishClassroomConnect;
  readonly disconnectClassroom: DisconnectClassroom;
  readonly listClassroomCourses: ListClassroomCourses;
  readonly importClassroomRoster: ImportClassroomRoster;
  readonly shareAssignment: ShareAssignment;
  readonly postWordToClassroom: PostWordToClassroom;
  readonly sendPresentationToClassroom: SendPresentationToClassroom;
  /** Canva, when it is on; null hides every Canva button. */
  readonly canva: CanvaFeature | null;
  /** Microsoft (OneDrive), when it is on; null hides every OneDrive button. */
  readonly microsoft: MicrosoftFeature | null;
  /** Microsoft Teams, when Microsoft and the Teams switch are on; null hides every Teams button. */
  readonly teams: TeamsFeature | null;
  /** LTI school systems, when LTI_PROVIDER turns them on; null keeps every LTI page away. */
  readonly lti: LtiFeature | null;
  readonly downloadPresentationFile: DownloadPresentationFile;
  readonly startChat: StartChat;
  readonly sendChatMessage: SendChatMessage;
  readonly getChat: GetChat;
  readonly captureLead: CaptureLead;
  readonly listLeads: ListLeads;
  readonly updateLeadStatus: UpdateLeadStatus;
  readonly getFollowUpSwitch: GetFollowUpSwitch;
  readonly setFollowUpSwitch: SetFollowUpSwitch;
  readonly unsubscribeFromFollowUps: UnsubscribeFromFollowUps;
  readonly throttle: Throttle;
  readonly recordActivity: RecordActivity;
  readonly listActivity: ListActivity;
  readonly listApprovals: ListApprovals;
  /** Whether the first super admin setup page is on (a key is set). */
  readonly superAdminSetupAvailable: boolean;
  /** The owner's sign-in email (OWNER_EMAIL), or null when not set. */
  readonly ownerEmail: string | null;
  /** Null while RESEND_INBOUND_SECRET is not set: the inbox's webhook is off. */
  readonly acceptInboundEmail: AcceptInboundEmail | null;
  readonly listInbox: ListInbox;
  readonly sendInboxReply: SendInboxReply;
  readonly dismissInboxMessage: DismissInboxMessage;
  readonly listSocialPosts: ListSocialPosts;
  readonly requestSocialPosts: RequestSocialPosts;
  readonly decideSocialPost: DecideSocialPost;
  readonly requestOutreachLetter: RequestOutreachLetter;
  readonly listLeadOutreach: ListLeadOutreach;
  readonly sendOutreachLetter: SendOutreachLetter;
  readonly dismissOutreachLetter: DismissOutreachLetter;
  readonly requestGenerationSources: RequestGenerationSources;
  readonly getGenerationSources: GetGenerationSources;
  readonly setUpFirstSuperAdmin: SetUpFirstSuperAdmin;
  readonly requestPasswordReset: RequestPasswordReset;
  readonly setPassword: SetPassword;
  readonly confirmEmail: ConfirmEmail;
  readonly resendEmailConfirmation: ResendEmailConfirmation;
  readonly suspendUser: SuspendUser;
  readonly reinstateUser: ReinstateUser;
  readonly blockDomain: BlockDomain;
  readonly unblockDomain: UnblockDomain;
  readonly listBlockedDomains: ListBlockedDomains;
  readonly sendPasswordLink: SendPasswordLink;
  readonly listSchoolUsers: ListSchoolUsers;
  readonly changeUserRole: ChangeUserRole;
  readonly transferClasses: TransferClasses;
  readonly getPlatformOverview: GetPlatformOverview;
  readonly getBusinessAssistant: GetBusinessAssistant;
  readonly requestBusinessBrief: RequestBusinessBrief;
  readonly getSeoOverview: GetSeoOverview;
  readonly requestSeoRefresh: RequestSeoRefresh;
  readonly getBusinessHealth: GetBusinessHealth;
  readonly requestHealthRefresh: RequestHealthRefresh;
  readonly saveFixedCost: SaveFixedCost;
  readonly removeFixedCost: RemoveFixedCost;
  readonly requestSiteAudit: RequestSiteAudit;
  readonly listSnippetFixes: ListSnippetFixes;
  readonly requestSnippetFixes: RequestSnippetFixes;
  readonly applySnippetFix: ApplySnippetFix;
  readonly dismissSnippetFix: DismissSnippetFix;
  readonly blog: {
    readonly create: CreateBlogPost;
    readonly save: SaveBlogPost;
    readonly setPublished: SetBlogPublished;
    readonly uploadCover: UploadBlogCover;
    readonly removeCover: RemoveBlogCover;
    readonly remove: DeleteBlogPost;
    readonly listForEditors: ListBlogPostsForEditors;
    readonly getForEditor: GetBlogPostForEditor;
    readonly listPublished: ListPublishedPosts;
    readonly getPublished: GetPublishedPost;
    readonly cover: GetBlogCover;
    readonly brandedCover: GetBrandedCover;
    readonly startTopics: StartBlogTopics;
    readonly startDraft: StartBlogDraft;
    readonly startTranslation: StartBlogTranslation;
    readonly getPlan: GetBlogPlan;
    readonly savePlan: SaveBlogPlan;
    readonly requestFill: RequestBlogFill;
    readonly schedule: ScheduleBlogPost;
    readonly unschedule: UnscheduleBlogPost;
  };
  readonly listSchools: ListSchools;
  readonly createSchool: CreateSchool;
  readonly updateSchool: UpdateSchool;
  readonly deleteSchool: DeleteSchool;
  readonly listSchoolClasses: ListSchoolClasses;
  readonly getSchoolTrial: GetSchoolTrial;
  readonly extendSchoolTrial: ExtendSchoolTrial;
  readonly setSchoolPreview: SetSchoolPreview;
  readonly endSchoolTrial: EndSchoolTrial;
  readonly eraseEndedSchool: EraseEndedSchool;
  readonly listAllUsers: ListAllUsers;
  readonly createUser: CreateUser;
  readonly updateUser: UpdateUser;
  readonly deleteUser: DeleteUser;
  readonly importTeachers: ImportTeachers;
  readonly importSchoolStudents: ImportSchoolStudents;
  readonly getCommandCenter: GetCommandCenter;
  readonly getStudent360: GetStudent360;
  readonly getStudentSkills: GetStudentSkills;
  readonly getClassSkills: GetClassSkills;
  readonly requestSupportPlan: RequestSupportPlan;
  readonly getSupportPlanDraft: GetSupportPlanDraft;
  readonly approveSupportPlan: ApproveSupportPlan;
  readonly listSupportPlans: ListSupportPlans;
  readonly requestFamilyCard: RequestFamilyCard;
  readonly openStudyHelper: OpenStudyHelper;
  readonly askStudyHelper: AskStudyHelper;
  readonly getClassStudyHelper: GetClassStudyHelper;
  readonly saveStudyHelperSettings: SaveStudyHelperSettings;
  readonly setStudentStudyHelper: SetStudentStudyHelper;
  readonly requestProject: RequestProject;
  readonly listClassProjects: ListClassProjects;
  readonly listGrowth: ListGrowth;
  readonly listRecordViews: ListRecordViews;
  readonly listSchoolNames: ListSchoolNames;
  readonly getPilots: GetPilots;
  readonly getPilot: GetPilot;
  readonly createPilot: CreatePilot;
  readonly finishPilot: FinishPilot;
  readonly setPilotLesson: SetPilotLesson;
  readonly deletePilot: DeletePilot;
  readonly listAllPilots: ListAllPilots;
  readonly getImpactReports: GetImpactReports;
  readonly previewImpactReport: PreviewImpactReport;
  readonly publishImpactReport: PublishImpactReport;
  readonly getImpactReport: GetImpactReport;
  readonly setImpactSummary: SetImpactSummary;
  readonly setImpactInTotals: SetImpactInTotals;
  readonly shareImpactReport: ShareImpactReport;
  readonly stopSharingImpactReport: StopSharingImpactReport;
  readonly viewSharedImpactReport: ViewSharedImpactReport;
  readonly deleteImpactReport: DeleteImpactReport;
  readonly listAllImpactReports: ListAllImpactReports;
  readonly prepareShare: PrepareShare;
  readonly shareResource: ShareResource;
  readonly stopSharing: StopSharing;
  readonly browseLibrary: BrowseLibrary;
  readonly getSharedResource: GetSharedResource;
  readonly copySharedResource: CopySharedResource;
  readonly reportSharedResource: ReportSharedResource;
  readonly getAdminLibrary: GetAdminLibrary;
  readonly moderateShare: ModerateShare;
  readonly createGoal: CreateGoal;
  readonly setGoalStatus: SetGoalStatus;
  readonly deleteGoal: DeleteGoal;
  readonly writeReflection: WriteReflection;
  readonly retryCoaching: RetryCoaching;
  readonly setIdea: SetIdea;
  readonly deleteReflection: DeleteReflection;
  readonly requestMaterialReview: RequestMaterialReview;
  readonly deleteMaterialReview: DeleteMaterialReview;
  readonly getGrowthUsage: GetGrowthUsage;
  readonly getProject: GetProject;
  readonly listCourses: ListCourses;
  readonly createCourse: CreateCourse;
  readonly getCourse: GetCourse;
  readonly updateCourseDetails: UpdateCourseDetails;
  readonly changeCourseOutline: ChangeCourseOutline;
  readonly shareCourse: ShareCourse;
  readonly copyCourse: CopyCourse;
  readonly deleteCourse: DeleteCourse;
  readonly uploadCoursePicture: UploadCoursePicture;
  readonly getCoursePicture: GetCoursePicture;
  readonly getCourseLesson: GetCourseLesson;
  readonly updateCourseLesson: UpdateCourseLesson;
  readonly setCourseLessonReady: SetCourseLessonReady;
  readonly addCourseSource: AddCourseSource;
  readonly removeCourseSource: RemoveCourseSource;
  readonly requestCourseOutline: RequestCourseOutline;
  readonly requestCourseLesson: RequestCourseLesson;
  readonly requestCoursePicture: RequestCoursePicture;
  readonly requestCourseSources: RequestCourseSources;
  readonly getCourseProgress: GetCourseProgress;
  readonly listStudentCourses: ListStudentCourses;
  readonly openStudentCourse: OpenStudentCourse;
  readonly openStudentCourseLesson: OpenStudentCourseLesson;
  readonly finishCourseLesson: FinishCourseLesson;
  readonly getStudentCoursePicture: GetStudentCoursePicture;
  readonly openStudentCourseSlides: OpenStudentCourseSlides;
  readonly updateProject: UpdateProject;
  readonly assignProject: AssignProject;
  readonly deleteProject: DeleteProject;
  readonly getStudentProject: GetStudentProject;
  readonly getFamilyCard: GetFamilyCard;
  readonly listFamilyCards: ListFamilyCards;
  readonly updateFamilyCard: UpdateFamilyCard;
  readonly requestFamilyCardTranslations: RequestFamilyCardTranslations;
  readonly shareFamilyCard: ShareFamilyCard;
  readonly stopSharingFamilyCard: StopSharingFamilyCard;
  readonly linkFollowUpCheck: LinkFollowUpCheck;
  readonly recordSupportOutcome: RecordSupportOutcome;
  readonly getTimeSaved: GetTimeSaved;
  readonly getLearningProfile: GetLearningProfile;
  readonly setStudentSupports: SetStudentSupports;
  readonly shareSupports: ShareSupports;
  readonly getStudentTools: GetStudentTools;
  readonly getClassMap: GetClassMap;
  readonly chooseClassMap: ChooseClassMap;
  readonly markStandardTaught: MarkStandardTaught;
  readonly chooseEarlierSkill: ChooseEarlierSkill;
  readonly getStandardsSchedule: GetStandardsSchedule;
  readonly listStandardsSchedules: ListStandardsSchedules;
  readonly saveStandardsSchedule: SaveStandardsSchedule;
  readonly getSchoolMaps: GetSchoolMaps;
  readonly getObservations: GetObservations;
  readonly saveObservation: SaveObservation;
  readonly deleteObservation: DeleteObservation;
  readonly setSpokenAnswers: SetSpokenAnswers;
  readonly listClassSupports: ListClassSupports;
  readonly getClassroomIntelligence: GetClassroomIntelligence;
  readonly getStudentContacts: GetStudentContacts;
  readonly saveStudentContacts: SaveStudentContacts;
  readonly classPickupList: ClassPickupList;
  readonly addStudentNote: AddStudentNote;
  readonly deleteStudentNote: DeleteStudentNote;
  readonly requestStudentInsight: RequestStudentInsight;
  readonly startPrepBatch: StartPrepBatch;
  readonly resumePrepBatch: ResumePrepBatch;
  readonly getPrepBatch: GetPrepBatch;
  readonly listPrepBatches: ListPrepBatches;
  readonly countReadyPrepBatches: CountReadyPrepBatches;
  readonly updatePrepSelection: UpdatePrepSelection;
  readonly publishPrepBatch: PublishPrepBatch;
  readonly requestEmailTranslations: RequestEmailTranslations;
  readonly deletePrepBatch: DeletePrepBatch;
  readonly makeFormsQuiz: MakeFormsQuiz;
  readonly findFormsQuiz: FindFormsQuiz;
  readonly createGame: CreateGame;
  readonly updateGame: UpdateGame;
  readonly duplicateGame: DuplicateGame;
  readonly addItemsFromGame: AddItemsFromGame;
  readonly uploadGamePicture: UploadGamePicture;
  readonly listPlannedStandards: ListPlannedStandards;
  readonly getGamePicture: GetGamePicture;
  readonly getStudentGamePicture: GetStudentGamePicture;
  readonly getLiveGamePicture: GetLiveGamePicture;
  readonly listGames: ListGames;
  readonly getGame: GetGame;
  readonly deleteGame: DeleteGame;
  readonly requestGameDraft: RequestGameDraft;
  readonly getGameDraft: GetGameDraft;
  readonly requestGameExplanations: RequestGameExplanations;
  readonly getExplanationsDraft: GetExplanationsDraft;
  readonly saveGameGrading: SaveGameGrading;
  readonly assignGameHomework: AssignGameHomework;
  readonly closeGameHomework: CloseGameHomework;
  readonly reopenGameHomework: ReopenGameHomework;
  readonly deleteGameHomework: DeleteGameHomework;
  readonly listGameHomework: ListGameHomework;
  readonly getHomeworkProgress: GetHomeworkProgress;
  readonly startGameRound: StartGameRound;
  readonly finishGameRound: FinishGameRound;
  readonly startPreviewRound: StartPreviewRound;
  readonly finishPreviewRound: FinishPreviewRound;
  readonly getGameLeaderboard: GetGameLeaderboard;
  readonly getGameResults: GetGameResults;
  readonly confirmGameGrades: ConfirmGameGrades;
  readonly getSpeechClip: GetSpeechClip;
  readonly getSubPacket: GetSubPacket;
  readonly saveSubPacket: SaveSubPacket;
  readonly signUp: SignUp;
  readonly logIn: LogIn;
  readonly confirmSignIn: ConfirmSignIn;
  readonly describeSignInConfirmation: DescribeSignInConfirmation;
  readonly resumeSignIn: ResumeSignIn;
  readonly logOut: LogOut;
  readonly authenticate: AuthenticateSession;
  readonly signInWithGoogle: SignInWithGoogle;
  readonly updateProfile: UpdateProfile;
  readonly updateSchoolDetails: UpdateSchoolDetails;
  readonly nameSchool: NameSchool;
  readonly startCheckout: StartCheckout;
  readonly openBillingPortal: OpenBillingPortal;
  readonly handleBillingWebhook: HandleBillingWebhook;
  readonly getInvitePage: GetInvitePage;
  readonly exportSchoolData: ExportSchoolData;
  readonly requestSchoolDeletion: RequestSchoolDeletion;
  readonly cancelSchoolDeletion: CancelSchoolDeletion;
  readonly getSchoolDeletion: GetSchoolDeletion;
  readonly getSchoolOverview: GetSchoolOverview;
  readonly getSchoolLearning: GetSchoolLearning;
  readonly setSchoolFeatures: SetSchoolFeatures;
  readonly listCurriculumGuides: ListCurriculumGuides;
  readonly getSchoolStandards: GetSchoolStandards;
  readonly checkSchoolStandards: CheckSchoolStandards;
  readonly saveSchoolStandards: SaveSchoolStandards;
  readonly removeSchoolStandards: RemoveSchoolStandards;
  readonly getStandardsBook: GetStandardsBook;
  readonly postAnnouncement: PostAnnouncement;
  readonly deleteAnnouncement: DeleteAnnouncement;
  readonly listAnnouncements: ListAnnouncements;
  readonly addSchoolEvent: AddSchoolEvent;
  readonly deleteSchoolEvent: DeleteSchoolEvent;
  readonly listSchoolEvents: ListSchoolEvents;
  readonly readFamilyCalendar: ReadFamilyCalendar;
  readonly getLunchWeek: GetLunchWeek;
  readonly saveLunchWeek: SaveLunchWeek;
  readonly copyLastLunchWeek: CopyLastLunchWeek;
  readonly uploadLunchMenuPdf: UploadLunchMenuPdf;
  readonly removeLunchMenuPdf: RemoveLunchMenuPdf;
  readonly readLunchMenuPdf: ReadLunchMenuPdf;
  readonly readFamilyLunchPdf: ReadFamilyLunchPdf;
  readonly postSchoolDocument: PostSchoolDocument;
  readonly deleteSchoolDocument: DeleteSchoolDocument;
  readonly listSchoolDocuments: ListSchoolDocuments;
  readonly openSchoolDocument: OpenSchoolDocument;
  readonly getDocumentReturns: GetDocumentReturns;
  readonly reviewReturnedForm: ReviewReturnedForm;
  readonly openReturnedForm: OpenReturnedForm;
  readonly countReturnsToReview: CountReturnsToReview;
  readonly readFamilyDocument: ReadFamilyDocument;
  readonly uploadReturnedForm: UploadReturnedForm;
  readonly postConsentRequest: PostConsentRequest;
  readonly deleteConsentRequest: DeleteConsentRequest;
  readonly listConsentRequests: ListConsentRequests;
  readonly setConsentRules: SetConsentRules;
  readonly getConsentAnswers: GetConsentAnswers;
  readonly getConsentOverview: GetConsentOverview;
  readonly remindConsentFamilies: RemindConsentFamilies;
  readonly answerConsent: AnswerConsent;
  readonly sendProgressReports: SendProgressReports;
  readonly listProgressBatches: ListProgressBatches;
  readonly getProgressBatch: GetProgressBatch;
  readonly remindProgressFamilies: RemindProgressFamilies;
  readonly signProgressReport: SignProgressReport;
  readonly sendFamilyMessage: SendFamilyMessage;
  readonly readFamilyMessages: ReadFamilyMessages;
  readonly listFamilyConversations: ListFamilyConversations;
  readonly getFamilyConversation: GetFamilyConversation;
  readonly replyToFamily: ReplyToFamily;
  readonly countUnreadFamilyMessages: CountUnreadFamilyMessages;
  readonly getAdmissionSetup: GetAdmissionSetup;
  readonly saveAdmissionSettings: SaveAdmissionSettings;
  readonly newApplicationLink: NewApplicationLink;
  readonly openApplicationForm: OpenApplicationForm;
  readonly readApplicationSchoolLogo: ReadApplicationSchoolLogo;
  readonly submitApplication: SubmitApplication;
  readonly listApplications: ListApplications;
  readonly getApplication: GetApplication;
  readonly updateApplication: UpdateApplication;
  readonly enrollApplicant: EnrollApplicant;
  readonly deleteApplication: DeleteApplication;
  readonly listEnrollmentClasses: ListEnrollmentClasses;
  readonly countNewApplications: CountNewApplications;
  readonly uploadCurriculumGuide: UploadCurriculumGuide;
  readonly removeCurriculumGuide: RemoveCurriculumGuide;
  /** Packs the school data download into one ZIP file. */
  readonly zipFiles: ZipWriter;
  readonly createClass: CreateClass;
  readonly updateClass: UpdateClass;
  readonly archiveClass: ArchiveClass;
  readonly restoreClass: RestoreClass;
  readonly createSampleClass: CreateSampleClass;
  /** A visitor’s made-up school to try the app in, without signing up. */
  readonly startSampleSchool: StartSampleSchool;
  readonly getSampleSchool: GetSampleSchool;
  readonly removeSampleClass: RemoveSampleClass;
  readonly getClass: GetClass;
  readonly listClasses: ListClasses;
  readonly addStudent: AddStudent;
  readonly updateStudent: UpdateStudent;
  readonly deleteStudent: DeleteStudent;
  readonly listStudents: ListStudents;
  readonly importStudents: ImportStudents;
  readonly copyStudents: CopyStudents;
  readonly createSemester: CreateSemester;
  readonly updateSemester: UpdateSemester;
  readonly setActiveSemester: SetActiveSemester;
  readonly deleteSemester: DeleteSemester;
  readonly listSemesters: ListSemesters;
  readonly getOnboarding: GetOnboarding;
  readonly dismissOnboarding: DismissOnboarding;
  readonly getAttendanceSheet: GetAttendanceSheet;
  readonly saveAttendance: SaveAttendance;
  readonly submitAttendance: SubmitAttendance;
  readonly reopenAttendance: ReopenAttendance;
  readonly listAttendanceDays: ListAttendanceDays;
  readonly getAttendanceOverview: GetAttendanceOverview;
  readonly getAttendanceReport: GetAttendanceReport;
  readonly listGradeCategories: ListGradeCategories;
  readonly addGradeCategory: AddGradeCategory;
  readonly addStandardCategories: AddStandardCategories;
  readonly updateGradeCategory: UpdateGradeCategory;
  readonly deleteGradeCategory: DeleteGradeCategory;
  readonly listAssignments: ListAssignments;
  readonly createAssignment: CreateAssignment;
  readonly updateAssignment: UpdateAssignment;
  readonly deleteAssignment: DeleteAssignment;
  readonly getGradeEntry: GetGradeEntry;
  readonly saveGrades: SaveGrades;
  readonly getGradebook: GetGradebook;
  readonly createFolder: CreateFolder;
  readonly createPlan: CreatePlan;
  readonly deleteFolder: DeleteFolder;
  readonly deletePlan: DeletePlan;
  readonly deleteTemplate: DeleteTemplate;
  readonly duplicatePlan: DuplicatePlan;
  readonly getDraftedPlan: GetDraftedPlan;
  readonly getJob: GetJob;
  readonly getPlan: GetPlan;
  readonly listFolders: ListFolders;
  readonly listPlans: ListPlans;
  readonly listTemplates: ListTemplates;
  readonly movePlan: MovePlan;
  readonly requestLessonPlanDraft: RequestLessonPlanDraft;
  readonly saveAsTemplate: SaveAsTemplate;
  readonly startFromTemplate: StartFromTemplate;
  readonly updateFolder: UpdateFolder;
  readonly updatePlan: UpdatePlan;
  readonly getGradebookReport: GetGradebookReport;
  readonly getReportCards: GetReportCards;
  readonly saveReportCardComment: SaveReportCardComment;
  readonly reportCardRenderer: ReportCardRenderer;
  readonly uploadSchoolLogo: UploadSchoolLogo;
  readonly removeSchoolLogo: RemoveSchoolLogo;
  readonly getSchoolLogo: GetSchoolLogo;
  readonly readFamilySchoolLogo: ReadFamilySchoolLogo;
  readonly makeCalendarLink: MakeCalendarLink;
  readonly turnOffCalendarLink: TurnOffCalendarLink;
  readonly getCalendarLinkStatus: GetCalendarLinkStatus;
  readonly readCalendarFeed: ReadCalendarFeed;
  /** Today's date where the teacher is. */
  readonly today: (timeZone: string) => LocalDate;
  readonly google: GoogleIdentity;
  readonly tokens: RandomTokenGenerator;
  /** The header that carries the billing provider's webhook signature. */
  readonly webhookSignatureHeader: string;
  /** Development and test only: the "Pay" button of the in-app checkout. */
  readonly localCheckout: LocalCheckoutSimulator | null;
  /** Development and test only: signs the code of the in-app Google account picker. */
  readonly issueLocalGoogleCode: ((profile: GoogleProfile) => string) | null;
}

interface Billing {
  readonly checkout: CheckoutSessions;
  readonly billingEvents: BillingEvents;
  readonly billingRewards: BillingRewards;
  readonly subscriptionRenewal: SubscriptionRenewal;
  readonly billingPortal: BillingPortal;
  readonly webhookSignatureHeader: string;
  readonly localCheckout: LocalCheckoutSimulator | null;
}

/**
 * Google Classroom and Forms, or their stand-ins for development and tests. The stand-in's tokens are fake, so
 * they are sealed with a fixed key (the same in every server instance); production refuses it.
 */
function classroomFor(config: ClassroomConfig) {
  if (config.provider === 'local') {
    const classroom = new LocalClassroom();
    return {
      cipher: new AesGcmCipher(
        createHash('sha256').update('teacherhubpro-local-classroom').digest('base64'),
      ),
      classroomAuth: new LocalClassroomAuthorization(),
      classroomCourses: classroom,
      classroomCoursework: classroom,
      googleForms: new LocalForms(),
      googleDrive: new LocalDrive(),
      googleSlides: new LocalSlides(),
    };
  }
  const classroom = new GoogleClassroom();
  return {
    cipher: new AesGcmCipher(config.encryptionKey),
    classroomAuth: new GoogleClassroomAuthorization({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
    }),
    classroomCourses: classroom,
    classroomCoursework: loggedCoursework(classroom),
    googleForms: new GoogleFormsApi(),
    googleDrive: loggedDrive(new GoogleDriveApi()),
    googleSlides: loggedSlides(new GoogleSlidesApi()),
  };
}

/**
 * Canva's Connect API, its stand-in for development and tests (fake tokens, sealed with a fixed
 * key), or nothing when it is off.
 */
function canvaFor(config: CanvaConfig) {
  if (config.provider === 'off') return null;
  if (config.provider === 'local') {
    return {
      cipher: new AesGcmCipher(
        createHash('sha256').update('teacherhubpro-local-canva').digest('base64'),
      ),
      canvaAuth: new LocalCanvaAuthorization(),
      canvaDesigns: new LocalCanvaDesigns(),
    };
  }
  return {
    cipher: new AesGcmCipher(config.encryptionKey),
    canvaAuth: new CanvaConnectAuthorization({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
    }),
    canvaDesigns: new CanvaConnectDesigns(),
  };
}

/** Teams reads classes and posts assignments through one adapter. */
const teamsOf = (teams: TeamsClasses & TeamsAssignments) => ({
  teamsClasses: teams,
  teamsAssignments: teams,
});

/**
 * The Microsoft identity platform and Graph, their stand-ins for development and tests (fake
 * tokens, sealed with a fixed key), or nothing when it is off.
 */
function microsoftFor(config: MicrosoftConfig) {
  if (config.provider === 'off') return null;
  if (config.provider === 'local') {
    return {
      cipher: new AesGcmCipher(
        createHash('sha256').update('teacherhubpro-local-microsoft').digest('base64'),
      ),
      microsoftAuth: new LocalMicrosoftAuthorization(),
      oneDriveFiles: new LocalOneDriveFiles(),
      ...teamsOf(new LocalTeams()),
    };
  }
  return {
    cipher: new AesGcmCipher(config.encryptionKey),
    microsoftAuth: new MicrosoftIdentityAuthorization({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
    }),
    oneDriveFiles: new OneDriveGraphFiles(),
    ...teamsOf(new TeamsGraph()),
  };
}

/**
 * LTI: the tool's signing keys are sealed with the token key (a fixed key for the pretend course
 * system), and launch tokens are checked against each course system's published keys. In local
 * mode the pretend course system's own keys are read directly; it is never offered in production.
 */
function ltiFor(config: LtiConfig, appUrl: string) {
  if (config.provider === 'off') return null;
  if (config.provider === 'local') {
    const testLms = new LocalLtiPlatform({
      issuer: `${appUrl}/test-lms`,
      jwksUrl: `${appUrl}/api/test-lms/jwks`,
      tokenUrl: `${appUrl}/api/test-lms/token`,
      membershipsUrl: `${appUrl}/api/test-lms/memberships`,
      lineItemsUrl: `${appUrl}/api/test-lms/lineitems`,
    });
    return {
      cipher: new AesGcmCipher(localLtiSealKey()),
      ltiTokenVerifier: new JoseLtiTokenVerifier(testLms.keyResolver(remoteKeySet)),
      testLms,
    };
  }
  return {
    cipher: new AesGcmCipher(config.encryptionKey),
    ltiTokenVerifier: new JoseLtiTokenVerifier(),
    testLms: null,
  };
}

function billingFor(config: BillingConfig, appUrl: string): Billing {
  if (config.provider === 'local') {
    return {
      checkout: new LocalCheckoutSessions(appUrl),
      billingEvents: new LocalBillingEvents(config.secret),
      billingRewards: new LocalBillingRewards(),
      subscriptionRenewal: new LocalSubscriptionRenewal(),
      billingPortal: new LocalBillingPortal(),
      webhookSignatureHeader: LocalCheckoutSimulator.signatureHeader,
      localCheckout: new LocalCheckoutSimulator(appUrl, config.secret),
    };
  }
  const stripe = createStripeClient(config.secretKey);
  return {
    checkout: new StripeCheckoutSessions(stripe),
    billingEvents: new StripeBillingEvents(stripe, config.webhookSecret),
    billingRewards: new StripeBillingRewards(stripe),
    subscriptionRenewal: new StripeSubscriptionRenewal(stripe),
    billingPortal: new StripeBillingPortal(stripe),
    webhookSignatureHeader: 'stripe-signature',
    localCheckout: null,
  };
}

function googleFor(config: GoogleConfig, appUrl: string) {
  return config.provider === 'local'
    ? {
        google: new LocalGoogleIdentity(appUrl, config.secret),
        issueLocalGoogleCode: (profile: GoogleProfile) =>
          issueLocalGoogleCode(config.secret, profile),
      }
    : {
        google: new GoogleOAuthIdentity({
          clientId: config.clientId,
          clientSecret: config.clientSecret,
        }),
        issueLocalGoogleCode: null,
      };
}

/** Composition root: the only place in the web app where concrete adapters are created. */
export function createAppContainer(
  config: WebConfig,
  db: ReturnType<typeof createDatabase> = createDatabase(config.databaseUrl),
): AppContainer {
  const billing = billingFor(config.billing, config.appUrl);
  const identity = googleFor(config.google, config.appUrl);
  const localMailer = new LocalMailer(db);
  const deps = {
    ...createPostgresRepositories(db),
    /** "My School" in every language: the name every new account starts with. */
    defaultSchoolNames: [
      ...new Set(locales.map((locale) => createTranslator(locale)('defaults.schoolName'))),
    ],
    ...billing,
    google: identity.google,
    ...classroomFor(config.classroom),
    clock: new SystemClock(),
    ids: new UuidIdGenerator(),
    tokens: new NodeRandomTokenGenerator(),
    tokenHasher: new Sha256TokenHasher(),
    passwordHasher: new ScryptPasswordHasher(),
    files: new PostgresFileStore(db),
    pictureCleaner: new MetadataPictureCleaner(),
    jobs: new PostgresJobQueue(db, new UuidIdGenerator()),
    seeds: new CryptoSeedSource(),
    ticketSigner: new HmacTicketSigner(config.realtime.ticketSecret),
    gameModes: defaultGameModes,
    appUrl: config.appUrl,
    setupKey: config.superAdminSetupKey,
    leadsNotifyEmail: config.leadsNotifyEmail,
    ownerEmail: config.ownerEmail,
    // Nothing is sent to addresses that can never receive mail, such as a sample school's teacher.
    mailer: new SkipUndeliverableMail(
      config.mail.provider === 'resend'
        ? loggedMailer(
            new ResendMailer({
              apiKey: config.mail.apiKey,
              from: config.mail.from,
              ...(config.mail.replyTo === undefined ? {} : { replyTo: config.mail.replyTo }),
            }),
            (line) => process.stdout.write(line),
          )
        : localMailer,
    ),
    mailTemplates: emailTemplates(config.appUrl),
    presentationFiles: new PptxPresentationWriter(),
    documentFiles: new DocxDocumentWriter(),
  };
  const canva = canvaFor(config.canva);
  const canvaDeps = canva === null ? null : { ...deps, ...canva };
  const microsoft = microsoftFor(config.microsoft);
  const microsoftDeps = microsoft === null ? null : { ...deps, ...microsoft };
  const lti = ltiFor(config.lti, config.appUrl);
  const ltiBase = lti === null ? null : { ...deps, ...lti };
  // The tool's keys also sign its requests to course systems (reading a course's class list) and
  // its answers to "Add content" (deep linking).
  const toolKeys = ltiBase === null ? null : new PostgresToolKeyStore(db, ltiBase);
  const ltiDeps =
    ltiBase === null || toolKeys === null
      ? null
      : {
          ...ltiBase,
          toolKeys,
          toolSigner: toolKeys,
          ltiMemberships: new HttpLtiMembershipsClient({
            signer: toolKeys,
            clock: ltiBase.clock,
            tokens: ltiBase.tokens,
          }),
        };
  // The business assistant: the worker writes the brief; the web only shows it and asks for one.
  const healthDeps = { health: deps.businessHealth, growth: deps.growth, clock: deps.clock };
  const businessDeps = {
    briefs: deps.businessBriefs,
    aiSpend: deps.aiSpend,
    clock: deps.clock,
    capCents: config.businessCapCents,
  };

  return {
    appUrl: config.appUrl,
    realtimeUrl: config.realtime.url,
    startLiveSession: new StartLiveSession(deps),
    listLiveSessions: new ListLiveSessions(deps),
    openLiveHost: new OpenLiveHost(deps),
    deleteLiveSession: new DeleteLiveSession(deps),
    getLiveInsights: new GetLiveInsights(deps),
    getLiveTypedAnswers: new GetLiveTypedAnswers(deps),
    findLiveSessionByPin: new FindLiveSessionByPin(deps),
    joinLiveSession: new JoinLiveSession(deps),
    findClassLive: new FindClassLive(deps),
    joinClassLive: new JoinClassLive(deps),
    verifyLiveTicket: new VerifyLiveTicket(deps),
    startLessonSession: new StartLessonSession(deps),
    openLessonHost: new OpenLessonHost(deps),
    listLessonSessions: new ListLessonSessions(deps),
    deleteLessonSession: new DeleteLessonSession(deps),
    getLessonResults: new GetLessonResults(deps),
    requestLessonMisconceptions: new RequestLessonMisconceptions(deps),
    getLessonMisconceptions: new GetLessonMisconceptions(deps),
    findLessonByPin: new FindLessonByPin(deps),
    joinLessonSession: new JoinLessonSession(deps),
    startSelfPacedRound: new StartSelfPacedRound(deps),
    finishSelfPacedRound: new FinishSelfPacedRound(deps),
    startLivePractice: new StartLivePractice(deps),
    finishLivePractice: new FinishLivePractice(deps),
    issuePortalLink: new IssuePortalLink(deps),
    emailPortalLink: new EmailPortalLink(deps),
    listPortalLinks: new ListPortalLinks(deps),
    revokePortalLink: new RevokePortalLink(deps),
    openFamilyPortal: new OpenFamilyPortal(deps),
    mailDelivers: config.mail.delivers,
    sentMailbox:
      config.mail.provider === 'local' && config.env !== 'production' ? localMailer : null,
    requestLearningPath: new RequestLearningPath(deps),
    suggestSkillPaths: new SuggestSkillPaths(deps),
    requestSkillPaths: new RequestSkillPaths(deps),
    getClassLearning: new GetClassLearning(deps),
    getLearningPath: new GetLearningPath(deps),
    updateLearningPath: new UpdateLearningPath(deps),
    assignLearningPath: new AssignLearningPath(deps),
    archiveLearningPath: new ArchiveLearningPath(deps),
    deleteLearningPath: new DeleteLearningPath(deps),
    getStudentLearning: new GetStudentLearning(deps),
    listStudentPaths: new ListStudentPaths(deps),
    openLearnerLesson: new OpenLearnerLesson(deps),
    submitLessonCheck: new SubmitLessonCheck(deps),
    requestGeneration: new RequestGeneration(deps),
    listGenerations: new ListGenerations(deps),
    getGeneration: new GetGeneration(deps),
    deleteGeneration: new DeleteGeneration(deps),
    requestPresentationDraft: new RequestPresentationDraft(deps),
    createPresentation: new CreatePresentation(deps),
    listPresentations: new ListPresentations(deps),
    getPresentation: new GetPresentation(deps),
    updatePresentation: new UpdatePresentation(deps),
    setPresentationStandards: new SetPresentationStandards(deps),
    deletePresentation: new DeletePresentation(deps),
    requestRubricDraft: new RequestRubricDraft(deps),
    createRubric: new CreateRubric(deps),
    listRubrics: new ListRubrics(deps),
    getRubric: new GetRubric(deps),
    updateRubric: new UpdateRubric(deps),
    deleteRubric: new DeleteRubric(deps),
    requestSpeech: new RequestSpeech({ ...deps, voice: config.voice }),
    saveQuestions: new SaveQuestions(deps),
    saveInstructions: new SaveInstructions(deps),
    uploadAttachment: new UploadAttachment(deps),
    deleteAttachment: new DeleteAttachment(deps),
    listAttachments: new ListAttachments(deps),
    getAttachmentFile: new GetAttachmentFile(deps),
    requestPdfImport: new RequestPdfImport(deps),
    getImportedTest: new GetImportedTest(deps),
    issueLinks: new IssueLinks(deps),
    listLinks: new ListLinks(deps),
    revokeLink: new RevokeLink(deps),
    reissueLink: new ReissueLink(deps),
    openStudentLink: new OpenStudentLink(deps),
    getStudentAssignment: new GetStudentAssignment(deps),
    submitAnswers: new SubmitAnswers(deps),
    getStudentAttachment: new GetStudentAttachment(deps),
    listSubmissions: new ListSubmissions(deps),
    getAssignmentOverview: new GetAssignmentOverview(deps),
    getAssignmentStandards: new GetAssignmentStandards(deps),
    setAssignmentStandards: new SetAssignmentStandards(deps),
    listAssignmentSummaries: new ListAssignmentSummaries(deps),
    tagQuestionStandards: new TagQuestionStandards(deps),
    requestStandardSuggestions: new RequestStandardSuggestions(deps),
    getStandardSuggestions: new GetStandardSuggestions(deps),
    approveStandardSuggestions: new ApproveStandardSuggestions(deps),
    requestAdaptation: new RequestAdaptation(deps),
    getAdaptationDraft: new GetAdaptationDraft(deps),
    approveAdaptation: new ApproveAdaptation(deps),
    listAssignmentVersions: new ListAssignmentVersions(deps),
    deleteAssignmentVersion: new DeleteAssignmentVersion(deps),
    requestGameAdaptation: new RequestGameAdaptation(deps),
    getGameAdaptationDraft: new GetGameAdaptationDraft(deps),
    approveGameAdaptation: new ApproveGameAdaptation(deps),
    listGameVersions: new ListGameVersions(deps),
    deleteGameVersion: new DeleteGameVersion(deps),
    getStandardsCoverage: new GetStandardsCoverage(deps),
    getSchoolStandardsCoverage: new GetSchoolStandardsCoverage(deps),
    requestAiGrading: new RequestAiGrading(deps),
    confirmGrade: new ConfirmGrade(deps),
    gradeByHand: new GradeByHand(deps),
    startClassroomConnect: new StartClassroomConnect(deps),
    finishClassroomConnect: new FinishClassroomConnect(deps),
    disconnectClassroom: new DisconnectClassroom(deps),
    listClassroomCourses: new ListClassroomCourses(deps),
    importClassroomRoster: new ImportClassroomRoster(deps),
    shareAssignment: new ShareAssignment(deps),
    postWordToClassroom: new PostWordToClassroom(deps),
    sendPresentationToClassroom: new SendPresentationToClassroom(deps),
    canva:
      canvaDeps === null
        ? null
        : {
            startConnect: new StartCanvaConnect(canvaDeps),
            finishConnect: new FinishCanvaConnect(canvaDeps),
            disconnect: new DisconnectCanva(canvaDeps),
            connected: new CanvaConnected(canvaDeps),
            sendPresentation: new SendPresentationToCanva(canvaDeps),
            sendGeneration: new SendGenerationToCanva(canvaDeps),
          },
    microsoft:
      microsoftDeps === null
        ? null
        : {
            startConnect: new StartMicrosoftConnect(microsoftDeps),
            finishConnect: new FinishMicrosoftConnect(microsoftDeps),
            explainRefusal: new ExplainMicrosoftRefusal(microsoftDeps),
            disconnect: new DisconnectMicrosoft(microsoftDeps),
            connected: new MicrosoftConnected(microsoftDeps),
            savePresentation: new SavePresentationToOneDrive(microsoftDeps),
            saveGeneration: new SaveGenerationToOneDrive(microsoftDeps),
          },
    teams:
      microsoftDeps === null || !config.microsoftTeams
        ? null
        : {
            allowed: new TeamsAllowed(microsoftDeps),
            listClasses: new ListTeamsClasses(microsoftDeps),
            importRoster: new ImportTeamsRoster(microsoftDeps),
            shareAssignment: new ShareAssignmentToTeams(microsoftDeps),
            postWord: new PostWordToTeams(microsoftDeps),
          },
    lti:
      ltiDeps === null
        ? null
        : {
            register: new RegisterLtiPlatform(ltiDeps),
            list: new ListLtiPlatforms(ltiDeps),
            remove: new RemoveLtiPlatform(ltiDeps),
            setUpForSchool: new LtiSetUpForSchool(ltiDeps),
            startLogin: new StartLtiLogin(ltiDeps),
            completeLaunch: new CompleteLtiLaunch(ltiDeps),
            describeLink: new DescribeLtiLink(ltiDeps),
            link: new LinkLtiAccount(ltiDeps),
            listCourses: new ListLtiCourses(ltiDeps),
            importRoster: new ImportLtiRoster(ltiDeps),
            listPlaceable: new ListPlaceableContent(ltiDeps),
            place: new PlaceLtiContent(ltiDeps),
            gradeTargets: new ListLtiGradeTargets(ltiDeps),
            sendGrades: new StartLtiGradeSend(ltiDeps),
            toolKeys: ltiDeps.toolKeys,
            testLms: ltiDeps.testLms,
          },
    downloadPresentationFile: new DownloadPresentationFile(deps),
    startChat: new StartChat(deps),
    sendChatMessage: new SendChatMessage(deps),
    getChat: new GetChat(deps),
    captureLead: new CaptureLead(deps),
    listLeads: new ListLeads(deps),
    updateLeadStatus: new UpdateLeadStatus(deps),
    getFollowUpSwitch: new GetFollowUpSwitch(deps),
    setFollowUpSwitch: new SetFollowUpSwitch(deps),
    unsubscribeFromFollowUps: new UnsubscribeFromFollowUps(deps),
    throttle: new Throttle(deps),
    recordActivity: new RecordActivity(deps),
    listActivity: new ListActivity(deps),
    listApprovals: new ListApprovals(deps),
    superAdminSetupAvailable: config.superAdminSetupKey !== null,
    ownerEmail: config.ownerEmail,
    setUpFirstSuperAdmin: new SetUpFirstSuperAdmin(deps),
    requestPasswordReset: new RequestPasswordReset(deps),
    setPassword: new SetPassword(deps),
    confirmEmail: new ConfirmEmail(deps),
    resendEmailConfirmation: new ResendEmailConfirmation(deps),
    suspendUser: new SuspendUser(deps),
    reinstateUser: new ReinstateUser(deps),
    blockDomain: new BlockDomain(deps),
    unblockDomain: new UnblockDomain(deps),
    listBlockedDomains: new ListBlockedDomains(deps),
    sendPasswordLink: new SendPasswordLink(deps),
    listSchoolUsers: new ListSchoolUsers(deps),
    changeUserRole: new ChangeUserRole(deps),
    transferClasses: new TransferClasses(deps),
    getPlatformOverview: new GetPlatformOverview(deps),
    getBusinessAssistant: new GetBusinessAssistant(businessDeps),
    requestBusinessBrief: new RequestBusinessBrief(businessDeps),
    // The SEO page: the worker collects the search numbers; the web shows them and asks again.
    getSeoOverview: new GetSeoOverview(deps),
    requestSeoRefresh: new RequestSeoRefresh(deps),
    // Business health: the worker reads Stripe, Anthropic and Bunny; the page adds fixed costs.
    getBusinessHealth: new GetBusinessHealth(healthDeps),
    requestHealthRefresh: new RequestHealthRefresh(deps),
    saveFixedCost: new SaveFixedCost({ ...healthDeps, ids: deps.ids }),
    removeFixedCost: new RemoveFixedCost(healthDeps),
    requestSiteAudit: new RequestSiteAudit(deps),
    listSnippetFixes: new ListSnippetFixes(deps),
    requestSnippetFixes: new RequestSnippetFixes({ ...deps, capCents: config.businessCapCents }),
    applySnippetFix: new ApplySnippetFix(deps),
    dismissSnippetFix: new DismissSnippetFix(deps),
    // The founder's inbox: Resend tells the app an email arrived; the worker reads and drafts.
    acceptInboundEmail:
      config.inboundSecret === null
        ? null
        : new AcceptInboundEmail({
            ...deps,
            verifier: new ResendWebhookVerifier(config.inboundSecret),
          }),
    listInbox: new ListInbox(deps),
    sendInboxReply: new SendInboxReply(deps),
    dismissInboxMessage: new DismissInboxMessage(deps),
    // Weekly social posts: the worker drafts on Mondays; the founder copies and marks them.
    listSocialPosts: new ListSocialPosts(deps),
    requestSocialPosts: new RequestSocialPosts({ ...deps, capCents: config.businessCapCents }),
    decideSocialPost: new DecideSocialPost(deps),
    // Outreach letters to leads: the worker drafts; the founder edits and sends.
    requestOutreachLetter: new RequestOutreachLetter({
      ...deps,
      capCents: config.businessCapCents,
    }),
    listLeadOutreach: new ListLeadOutreach(deps),
    sendOutreachLetter: new SendOutreachLetter(deps),
    dismissOutreachLetter: new DismissOutreachLetter(deps),
    // "Add sources (optional)" on AI Assistant content; the worker searches trusted sites.
    requestGenerationSources: new RequestGenerationSources(deps),
    getGenerationSources: new GetGenerationSources(deps),
    blog: {
      create: new CreateBlogPost(deps),
      save: new SaveBlogPost(deps),
      setPublished: new SetBlogPublished(deps),
      uploadCover: new UploadBlogCover(deps),
      removeCover: new RemoveBlogCover(deps),
      remove: new DeleteBlogPost(deps),
      listForEditors: new ListBlogPostsForEditors(deps),
      getForEditor: new GetBlogPostForEditor(deps),
      listPublished: new ListPublishedPosts(deps),
      getPublished: new GetPublishedPost(deps),
      cover: new GetBlogCover(deps),
      brandedCover: new GetBrandedCover(deps),
      startTopics: new StartBlogTopics({ ...deps, capCents: config.businessCapCents }),
      startDraft: new StartBlogDraft({ ...deps, capCents: config.businessCapCents }),
      startTranslation: new StartBlogTranslation({ ...deps, capCents: config.businessCapCents }),
      getPlan: new GetBlogPlan({ ...deps, capCents: config.businessCapCents }),
      savePlan: new SaveBlogPlan(deps),
      requestFill: new RequestBlogFill(deps),
      schedule: new ScheduleBlogPost(deps),
      unschedule: new UnscheduleBlogPost(deps),
    },
    listSchools: new ListSchools(deps),
    createSchool: new CreateSchool(deps),
    updateSchool: new UpdateSchool(deps),
    deleteSchool: new DeleteSchool(deps),
    listSchoolClasses: new ListSchoolClasses(deps),
    getSchoolTrial: new GetSchoolTrial(deps),
    extendSchoolTrial: new ExtendSchoolTrial(deps),
    setSchoolPreview: new SetSchoolPreview(deps),
    endSchoolTrial: new EndSchoolTrial(deps),
    eraseEndedSchool: new EraseEndedSchool(deps),
    listAllUsers: new ListAllUsers(deps),
    createUser: new CreateUser(deps),
    updateUser: new UpdateUser(deps),
    deleteUser: new DeleteUser(deps),
    importTeachers: new ImportTeachers(deps),
    importSchoolStudents: new ImportSchoolStudents(deps),
    getCommandCenter: new GetCommandCenter(deps),
    getStudentSkills: new GetStudentSkills(deps),
    getClassSkills: new GetClassSkills(deps),
    requestSupportPlan: new RequestSupportPlan(deps),
    getSupportPlanDraft: new GetSupportPlanDraft(deps),
    approveSupportPlan: new ApproveSupportPlan(deps),
    listSupportPlans: new ListSupportPlans(deps),
    requestFamilyCard: new RequestFamilyCard(deps),
    openStudyHelper: new OpenStudyHelper(deps),
    askStudyHelper: new AskStudyHelper(deps),
    getClassStudyHelper: new GetClassStudyHelper(deps),
    saveStudyHelperSettings: new SaveStudyHelperSettings(deps),
    setStudentStudyHelper: new SetStudentStudyHelper(deps),
    requestProject: new RequestProject(deps),
    listClassProjects: new ListClassProjects(deps),
    listGrowth: new ListGrowth(deps),
    listRecordViews: new ListRecordViews(deps),
    listSchoolNames: new ListSchoolNames(deps),
    getPilots: new GetPilots(deps),
    getPilot: new GetPilot(deps),
    createPilot: new CreatePilot(deps),
    finishPilot: new FinishPilot(deps),
    setPilotLesson: new SetPilotLesson(deps),
    deletePilot: new DeletePilot(deps),
    listAllPilots: new ListAllPilots(deps),
    getImpactReports: new GetImpactReports(deps),
    previewImpactReport: new PreviewImpactReport(deps),
    publishImpactReport: new PublishImpactReport(deps),
    getImpactReport: new GetImpactReport(deps),
    setImpactSummary: new SetImpactSummary(deps),
    setImpactInTotals: new SetImpactInTotals(deps),
    shareImpactReport: new ShareImpactReport(deps),
    stopSharingImpactReport: new StopSharingImpactReport(deps),
    viewSharedImpactReport: new ViewSharedImpactReport(deps),
    deleteImpactReport: new DeleteImpactReport(deps),
    listAllImpactReports: new ListAllImpactReports(deps),
    // The shared library (2.0 step 4.1): frozen copies of teachers' work, school or everyone.
    prepareShare: new PrepareShare(deps),
    shareResource: new ShareResource(deps),
    stopSharing: new StopSharing(deps),
    browseLibrary: new BrowseLibrary(deps),
    getSharedResource: new GetSharedResource(deps),
    copySharedResource: new CopySharedResource(deps),
    reportSharedResource: new ReportSharedResource(deps),
    getAdminLibrary: new GetAdminLibrary(deps),
    moderateShare: new ModerateShare(deps),
    createGoal: new CreateGoal(deps),
    setGoalStatus: new SetGoalStatus(deps),
    deleteGoal: new DeleteGoal(deps),
    writeReflection: new WriteReflection(deps),
    retryCoaching: new RetryCoaching(deps),
    setIdea: new SetIdea(deps),
    deleteReflection: new DeleteReflection(deps),
    requestMaterialReview: new RequestMaterialReview(deps),
    deleteMaterialReview: new DeleteMaterialReview(deps),
    getGrowthUsage: new GetGrowthUsage(deps),
    getProject: new GetProject(deps),
    listCourses: new ListCourses(deps),
    createCourse: new CreateCourse(deps),
    getCourse: new GetCourse(deps),
    updateCourseDetails: new UpdateCourseDetails(deps),
    changeCourseOutline: new ChangeCourseOutline(deps),
    shareCourse: new ShareCourse(deps),
    copyCourse: new CopyCourse(deps),
    deleteCourse: new DeleteCourse(deps),
    uploadCoursePicture: new UploadCoursePicture(deps),
    getCoursePicture: new GetCoursePicture(deps),
    getCourseLesson: new GetCourseLesson(deps),
    updateCourseLesson: new UpdateCourseLesson(deps),
    setCourseLessonReady: new SetCourseLessonReady(deps),
    addCourseSource: new AddCourseSource(deps),
    removeCourseSource: new RemoveCourseSource(deps),
    requestCourseOutline: new RequestCourseOutline(deps),
    requestCourseLesson: new RequestCourseLesson(deps),
    requestCoursePicture: new RequestCoursePicture(deps),
    requestCourseSources: new RequestCourseSources(deps),
    getCourseProgress: new GetCourseProgress(deps),
    listStudentCourses: new ListStudentCourses(deps),
    openStudentCourse: new OpenStudentCourse(deps),
    openStudentCourseLesson: new OpenStudentCourseLesson(deps),
    finishCourseLesson: new FinishCourseLesson(deps),
    getStudentCoursePicture: new GetStudentCoursePicture(deps),
    openStudentCourseSlides: new OpenStudentCourseSlides(deps),
    updateProject: new UpdateProject(deps),
    assignProject: new AssignProject(deps),
    deleteProject: new DeleteProject(deps),
    getStudentProject: new GetStudentProject(deps),
    getFamilyCard: new GetFamilyCard(deps),
    listFamilyCards: new ListFamilyCards(deps),
    updateFamilyCard: new UpdateFamilyCard(deps),
    requestFamilyCardTranslations: new RequestFamilyCardTranslations(deps),
    shareFamilyCard: new ShareFamilyCard(deps),
    stopSharingFamilyCard: new StopSharingFamilyCard(deps),
    linkFollowUpCheck: new LinkFollowUpCheck(deps),
    recordSupportOutcome: new RecordSupportOutcome(deps),
    getTimeSaved: new GetTimeSaved(deps),
    getLearningProfile: new GetLearningProfile(deps),
    setStudentSupports: new SetStudentSupports(deps),
    shareSupports: new ShareSupports(deps),
    getStudentTools: new GetStudentTools(deps),
    getClassMap: new GetClassMap(deps),
    chooseClassMap: new ChooseClassMap(deps),
    markStandardTaught: new MarkStandardTaught(deps),
    chooseEarlierSkill: new ChooseEarlierSkill(deps),
    getStandardsSchedule: new GetStandardsSchedule(deps),
    listStandardsSchedules: new ListStandardsSchedules(deps),
    saveStandardsSchedule: new SaveStandardsSchedule(deps),
    getSchoolMaps: new GetSchoolMaps(deps),
    getObservations: new GetObservations(deps),
    saveObservation: new SaveObservation(deps),
    deleteObservation: new DeleteObservation(deps),
    setSpokenAnswers: new SetSpokenAnswers(deps),
    listClassSupports: new ListClassSupports(deps),
    getClassroomIntelligence: new GetClassroomIntelligence(deps),
    getStudent360: new GetStudent360(deps),
    getStudentContacts: new GetStudentContacts(deps),
    saveStudentContacts: new SaveStudentContacts(deps),
    classPickupList: new ClassPickupList(deps),
    addStudentNote: new AddStudentNote(deps),
    deleteStudentNote: new DeleteStudentNote(deps),
    requestStudentInsight: new RequestStudentInsight(deps),
    startPrepBatch: new StartPrepBatch(deps),
    resumePrepBatch: new ResumePrepBatch(deps),
    getPrepBatch: new GetPrepBatch(deps),
    listPrepBatches: new ListPrepBatches(deps),
    countReadyPrepBatches: new CountReadyPrepBatches(deps),
    updatePrepSelection: new UpdatePrepSelection(deps),
    publishPrepBatch: new PublishPrepBatch(deps),
    requestEmailTranslations: new RequestEmailTranslations(deps),
    deletePrepBatch: new DeletePrepBatch(deps),
    makeFormsQuiz: new MakeFormsQuiz(deps),
    findFormsQuiz: new FindFormsQuiz(deps),
    createGame: new CreateGame(deps),
    updateGame: new UpdateGame(deps),
    duplicateGame: new DuplicateGame(deps),
    addItemsFromGame: new AddItemsFromGame(deps),
    uploadGamePicture: new UploadGamePicture(deps),
    listPlannedStandards: new ListPlannedStandards(deps),
    getGamePicture: new GetGamePicture(deps),
    getStudentGamePicture: new GetStudentGamePicture(deps),
    getLiveGamePicture: new GetLiveGamePicture(deps),
    listGames: new ListGames(deps),
    getGame: new GetGame(deps),
    deleteGame: new DeleteGame(deps),
    requestGameDraft: new RequestGameDraft(deps),
    getGameDraft: new GetGameDraft(deps),
    requestGameExplanations: new RequestGameExplanations(deps),
    getExplanationsDraft: new GetExplanationsDraft(deps),
    saveGameGrading: new SaveGameGrading(deps),
    assignGameHomework: new AssignGameHomework(deps),
    closeGameHomework: new CloseGameHomework(deps),
    reopenGameHomework: new ReopenGameHomework(deps),
    deleteGameHomework: new DeleteGameHomework(deps),
    listGameHomework: new ListGameHomework(deps),
    getHomeworkProgress: new GetHomeworkProgress(deps),
    startGameRound: new StartGameRound(deps),
    finishGameRound: new FinishGameRound(deps),
    startPreviewRound: new StartPreviewRound(deps),
    finishPreviewRound: new FinishPreviewRound(deps),
    getGameLeaderboard: new GetGameLeaderboard(deps),
    getGameResults: new GetGameResults(deps),
    confirmGameGrades: new ConfirmGameGrades(deps),
    getSpeechClip: new GetSpeechClip(deps),
    getSubPacket: new GetSubPacket(deps),
    saveSubPacket: new SaveSubPacket(deps),
    signUp: new SignUp(deps),
    logIn: new LogIn(deps),
    confirmSignIn: new ConfirmSignIn(deps),
    describeSignInConfirmation: new DescribeSignInConfirmation(deps),
    resumeSignIn: new ResumeSignIn(deps),
    logOut: new LogOut(deps),
    authenticate: new AuthenticateSession(deps),
    signInWithGoogle: new SignInWithGoogle(deps),
    updateProfile: new UpdateProfile(deps),
    updateSchoolDetails: new UpdateSchoolDetails(deps),
    nameSchool: new NameSchool(deps),
    startCheckout: new StartCheckout(deps),
    openBillingPortal: new OpenBillingPortal(deps),
    handleBillingWebhook: new HandleBillingWebhook(deps),
    getInvitePage: new GetInvitePage(deps),
    exportSchoolData: new ExportSchoolData(deps),
    requestSchoolDeletion: new RequestSchoolDeletion(deps),
    cancelSchoolDeletion: new CancelSchoolDeletion(deps),
    getSchoolDeletion: new GetSchoolDeletion(deps),
    getSchoolOverview: new GetSchoolOverview(deps),
    getSchoolLearning: new GetSchoolLearning(deps),
    setSchoolFeatures: new SetSchoolFeatures(deps),
    listCurriculumGuides: new ListCurriculumGuides(deps),
    getSchoolStandards: new GetSchoolStandards(deps),
    checkSchoolStandards: new CheckSchoolStandards(deps),
    saveSchoolStandards: new SaveSchoolStandards(deps),
    removeSchoolStandards: new RemoveSchoolStandards(deps),
    getStandardsBook: new GetStandardsBook(deps),
    postAnnouncement: new PostAnnouncement(deps),
    deleteAnnouncement: new DeleteAnnouncement(deps),
    listAnnouncements: new ListAnnouncements(deps),
    addSchoolEvent: new AddSchoolEvent(deps),
    deleteSchoolEvent: new DeleteSchoolEvent(deps),
    listSchoolEvents: new ListSchoolEvents(deps),
    readFamilyCalendar: new ReadFamilyCalendar(deps),
    getLunchWeek: new GetLunchWeek(deps),
    saveLunchWeek: new SaveLunchWeek(deps),
    copyLastLunchWeek: new CopyLastLunchWeek(deps),
    uploadLunchMenuPdf: new UploadLunchMenuPdf(deps),
    removeLunchMenuPdf: new RemoveLunchMenuPdf(deps),
    readLunchMenuPdf: new ReadLunchMenuPdf(deps),
    readFamilyLunchPdf: new ReadFamilyLunchPdf(deps),
    postSchoolDocument: new PostSchoolDocument(deps),
    deleteSchoolDocument: new DeleteSchoolDocument(deps),
    listSchoolDocuments: new ListSchoolDocuments(deps),
    openSchoolDocument: new OpenSchoolDocument(deps),
    getDocumentReturns: new GetDocumentReturns(deps),
    reviewReturnedForm: new ReviewReturnedForm(deps),
    openReturnedForm: new OpenReturnedForm(deps),
    countReturnsToReview: new CountReturnsToReview(deps),
    readFamilyDocument: new ReadFamilyDocument(deps),
    uploadReturnedForm: new UploadReturnedForm(deps),
    postConsentRequest: new PostConsentRequest(deps),
    deleteConsentRequest: new DeleteConsentRequest(deps),
    listConsentRequests: new ListConsentRequests(deps),
    setConsentRules: new SetConsentRules(deps),
    getConsentAnswers: new GetConsentAnswers(deps),
    getConsentOverview: new GetConsentOverview(deps),
    remindConsentFamilies: new RemindConsentFamilies(deps),
    answerConsent: new AnswerConsent(deps),
    sendProgressReports: new SendProgressReports(deps),
    listProgressBatches: new ListProgressBatches(deps),
    getProgressBatch: new GetProgressBatch(deps),
    remindProgressFamilies: new RemindProgressFamilies(deps),
    signProgressReport: new SignProgressReport(deps),
    sendFamilyMessage: new SendFamilyMessage(deps),
    readFamilyMessages: new ReadFamilyMessages(deps),
    listFamilyConversations: new ListFamilyConversations(deps),
    getFamilyConversation: new GetFamilyConversation(deps),
    replyToFamily: new ReplyToFamily(deps),
    countUnreadFamilyMessages: new CountUnreadFamilyMessages(deps),
    getAdmissionSetup: new GetAdmissionSetup(deps),
    saveAdmissionSettings: new SaveAdmissionSettings(deps),
    newApplicationLink: new NewApplicationLink(deps),
    openApplicationForm: new OpenApplicationForm(deps),
    readApplicationSchoolLogo: new ReadApplicationSchoolLogo(deps),
    submitApplication: new SubmitApplication(deps),
    listApplications: new ListApplications(deps),
    getApplication: new GetApplication(deps),
    updateApplication: new UpdateApplication(deps),
    enrollApplicant: new EnrollApplicant(deps),
    deleteApplication: new DeleteApplication(deps),
    listEnrollmentClasses: new ListEnrollmentClasses(deps),
    countNewApplications: new CountNewApplications(deps),
    uploadCurriculumGuide: new UploadCurriculumGuide(deps),
    removeCurriculumGuide: new RemoveCurriculumGuide(deps),
    zipFiles: new JsZipWriter(),
    createClass: new CreateClass(deps),
    updateClass: new UpdateClass(deps),
    archiveClass: new ArchiveClass(deps),
    restoreClass: new RestoreClass(deps),
    createSampleClass: new CreateSampleClass(deps),
    startSampleSchool: new StartSampleSchool(deps),
    getSampleSchool: new GetSampleSchool(deps),
    removeSampleClass: new RemoveSampleClass(deps),
    getClass: new GetClass(deps),
    listClasses: new ListClasses(deps),
    addStudent: new AddStudent(deps),
    updateStudent: new UpdateStudent(deps),
    deleteStudent: new DeleteStudent(deps),
    listStudents: new ListStudents(deps),
    importStudents: new ImportStudents(deps),
    copyStudents: new CopyStudents(deps),
    createSemester: new CreateSemester(deps),
    updateSemester: new UpdateSemester(deps),
    setActiveSemester: new SetActiveSemester(deps),
    deleteSemester: new DeleteSemester(deps),
    listSemesters: new ListSemesters(deps),
    getOnboarding: new GetOnboarding({ ...deps, items: defaultOnboardingItems }),
    dismissOnboarding: new DismissOnboarding(deps),
    getAttendanceSheet: new GetAttendanceSheet(deps),
    saveAttendance: new SaveAttendance(deps),
    submitAttendance: new SubmitAttendance(deps),
    reopenAttendance: new ReopenAttendance(deps),
    listAttendanceDays: new ListAttendanceDays(deps),
    getAttendanceOverview: new GetAttendanceOverview(deps),
    getAttendanceReport: new GetAttendanceReport(deps),
    listGradeCategories: new ListGradeCategories(deps),
    addGradeCategory: new AddGradeCategory(deps),
    addStandardCategories: new AddStandardCategories(deps),
    updateGradeCategory: new UpdateGradeCategory(deps),
    deleteGradeCategory: new DeleteGradeCategory(deps),
    listAssignments: new ListAssignments(deps),
    createAssignment: new CreateAssignment(deps),
    updateAssignment: new UpdateAssignment(deps),
    deleteAssignment: new DeleteAssignment(deps),
    getGradeEntry: new GetGradeEntry(deps),
    saveGrades: new SaveGrades(deps),
    getGradebook: new GetGradebook(deps),
    createFolder: new CreateFolder(deps),
    createPlan: new CreatePlan(deps),
    deleteFolder: new DeleteFolder(deps),
    deletePlan: new DeletePlan(deps),
    deleteTemplate: new DeleteTemplate(deps),
    duplicatePlan: new DuplicatePlan(deps),
    getDraftedPlan: new GetDraftedPlan(deps),
    getJob: new GetJob(deps),
    getPlan: new GetPlan(deps),
    listFolders: new ListFolders(deps),
    listPlans: new ListPlans(deps),
    listTemplates: new ListTemplates(deps),
    movePlan: new MovePlan(deps),
    requestLessonPlanDraft: new RequestLessonPlanDraft(deps),
    saveAsTemplate: new SaveAsTemplate(deps),
    startFromTemplate: new StartFromTemplate(deps),
    updateFolder: new UpdateFolder(deps),
    updatePlan: new UpdatePlan(deps),
    getGradebookReport: new GetGradebookReport(deps),
    getReportCards: new GetReportCards(deps),
    saveReportCardComment: new SaveReportCardComment(deps),
    reportCardRenderer: new PdfLibReportCardRenderer(),
    uploadSchoolLogo: new UploadSchoolLogo(deps),
    removeSchoolLogo: new RemoveSchoolLogo(deps),
    getSchoolLogo: new GetSchoolLogo(deps),
    readFamilySchoolLogo: new ReadFamilySchoolLogo(deps),
    makeCalendarLink: new MakeCalendarLink(deps),
    turnOffCalendarLink: new TurnOffCalendarLink(deps),
    getCalendarLinkStatus: new GetCalendarLinkStatus(deps),
    readCalendarFeed: new ReadCalendarFeed(deps),
    today: (timeZone) => localDateIn(deps.clock.now(), timeZone),
    google: identity.google,
    tokens: deps.tokens,
    webhookSignatureHeader: billing.webhookSignatureHeader,
    localCheckout: billing.localCheckout,
    issueLocalGoogleCode: identity.issueLocalGoogleCode,
  };
}

let instance: AppContainer | undefined;

/** The process-wide container, built on first use from the environment. Misconfiguration fails loudly. */
export function getAppContainer(): AppContainer {
  if (instance) return instance;
  const config = parseWebConfig(process.env);
  if (!config.ok) throw new Error(`Invalid configuration: ${config.error}`);
  for (const warning of config.value.warnings) {
    process.stderr.write(`Integration turned off: ${warning}\n`);
  }
  instance = createAppContainer(config.value);
  return instance;
}
