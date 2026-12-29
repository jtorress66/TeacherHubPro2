import {
  emptyLesson,
  type Course,
  type CourseAttempt,
  type CourseAttemptId,
  type CourseId,
  type CourseLesson,
  type CourseLessonId,
  type CourseUnitId,
  type LessonWriting,
  type Observation,
  type ObservationId,
  publishImpactReport,
  type ImpactContent,
  type ImpactReport,
  type ImpactReportId,
  newReport,
  newSharedResource,
  planShare,
  type ResourceReport,
  type ResourceReportId,
  type SharedResource,
  type SharedResourceId,
  finishPilot,
  newPilot,
  newGoal,
  newMaterialReview,
  newReflection,
  reviewCriteria,
  withCoaching,
  type Coaching,
  type GrowthGoal,
  type Pilot,
  type PilotId,
  type PilotReport,
  type GrowthGoalId,
  type MaterialReview,
  type MaterialReviewId,
  type Reflection,
  type ReflectionId,
  type ReviewContent,
  newProject,
  type Project,
  type ProjectContent,
  type ProjectId,
  createAnnouncement,
  createSchoolEvent,
  type AnnouncementId,
  type AnnouncementInput,
  type SchoolEventId,
  type SchoolEventInput,
  type LtiPlatform,
  type LtiPlatformId,
  connectCanva,
  connectMicrosoft,
  connectClassroom,
  createAttachment,
  createStudentLink,
  type Attachment,
  type ClassroomConnection,
  type StudentLink,
  createContentRequest,
  createGeneration,
  createPresentation,
  createRubric,
  createSubPacket,
  type AiGeneration,
  type Presentation,
  type Rubric,
  type SubPacket,
  createAssignment,
  createClass,
  createGame,
  createGameHomework,
  createSupportPlan,
  newFamilyCard,
  newHelperSettings,
  newHelperTurn,
  createGamePlay,
  createLiveSession,
  createLearningPath,
  createPortalLink,
  type PortalLink,
  type LearningLesson,
  type LearningPath,
  type LearningPathInput,
  type LessonAttempt,
  joinPlayer,
  defaultGameModes,
  createGrade,
  createGradeCategory,
  createLessonPlan,
  createPlanFolder,
  templateFromPlan,
  type PlanFolder,
  type PlanTemplate,
  createSchool,
  createSemester,
  createStudent,
  createSubmission,
  createUser,
  openAttendanceSession,
  writeReportCardComment,
  startTrial,
  type AssignmentInput,
  type AttendanceSessionInput,
  type ClassInput,
  type GameInput,
  type GradeCategoryInput,
  type GradeInput,
  type LessonPlanInput,
  type ReportCardComment,
  type ReportCardCommentInput,
  type SchoolInput,
  type SemesterInput,
  type StudentInput,
  type SubmissionInput,
  type TrialInput,
  type UserInput,
} from '@thp/domain';
import type {
  CalendarFeed,
  CanvaConnection,
  MicrosoftConnection,
  GameHomework,
  GameHomeworkId,
  GamePlay,
  LiveAnswer,
  LivePlayer,
  LivePlayerId,
  LiveSession,
  LiveSessionId,
  LiveSessionInput,
  LearningPathId,
  LessonAttemptId,
  PortalLinkId,
  GamePlayId,
  AssignmentId,
  AssignmentVersion,
  AssignmentVersionId,
  GameVersion,
  GameVersionId,
  QuestionId,
  AttendanceSessionId,
  AttachmentId,
  StudentLinkId,
  GenerationId,
  PresentationId,
  RubricId,
  ClassId,
  GameId,
  GradeCategoryId,
  GradeId,
  LessonPlanId,
  PlanFolderId,
  PlanTemplateId,
  ReportCardCommentId,
  SchoolId,
  SemesterId,
  StudentId,
  SubmissionId,
  SubscriptionId,
  UserId,
  SupportPlan,
  SupportPlanId,
  FamilyCard,
  StudyHelperSettings,
  StudyHelperTurn,
  StudyHelperTurnId,
  FamilyCardId,
  SupportPlanFacts,
  StudentProfile,
  SupportPlanEdits,
  LocalDate,
} from '@thp/domain';
import { sampleGameContent } from './game-content.ts';
import { unwrap } from './unwrap.ts';

/** Builders for valid entities; pass only the fields a test cares about. */

const schoolId = 'school-1' as SchoolId;
const teacherId = 'teacher-1' as UserId;
const classId = 'class-1' as ClassId;

export const aSchool = (overrides: Partial<SchoolInput> = {}) =>
  unwrap(createSchool({ id: schoolId, name: 'Escuela Luz', ...overrides }));

/** An established teacher, who confirmed their email long ago. */
export const aUser = (overrides: Partial<UserInput> = {}) =>
  unwrap(
    createUser({
      id: teacherId,
      schoolId,
      email: 'teacher@school.edu',
      name: 'Ana López',
      emailConfirmedAt: new Date('2026-01-01T00:00:00.000Z'),
      ...overrides,
    }),
  );

export const aClass = (overrides: Partial<ClassInput> = {}) =>
  unwrap(createClass({ id: classId, schoolId, teacherId, name: 'Math 7', ...overrides }));

export const aStudent = (overrides: Partial<StudentInput> = {}) =>
  unwrap(
    createStudent({
      id: 'student-1' as StudentId,
      schoolId,
      classId,
      firstName: 'Ben',
      lastName: 'Ortiz',
      ...overrides,
    }),
  );

export const aSemester = (overrides: Partial<SemesterInput> = {}) =>
  unwrap(
    createSemester({
      id: 'semester-1' as SemesterId,
      schoolId,
      name: 'Fall',
      startDate: '2026-08-15',
      endDate: '2026-12-20',
      ...overrides,
    }),
  );

export const aLessonPlan = (overrides: Partial<LessonPlanInput> = {}) =>
  unwrap(
    createLessonPlan({
      id: 'plan-1' as LessonPlanId,
      schoolId,
      teacherId,
      body: { kind: 'weekly', weeks: [{ weekStart: '2026-09-07' }] },
      ...overrides,
    }),
  );

export const aPlanFolder = (overrides: Partial<PlanFolder> = {}): PlanFolder =>
  unwrap(
    createPlanFolder({
      id: 'folder-1' as PlanFolderId,
      schoolId,
      teacherId,
      name: 'Unit 1',
      ...overrides,
    }),
  );

export const aPlanTemplate = (overrides: Partial<PlanTemplate> = {}): PlanTemplate => ({
  ...unwrap(templateFromPlan(aLessonPlan(), 'template-1' as PlanTemplateId, 'My week')),
  ...overrides,
});

export const aGradeCategory = (overrides: Partial<GradeCategoryInput> = {}) =>
  unwrap(
    createGradeCategory({
      id: 'category-1' as GradeCategoryId,
      schoolId,
      classId,
      name: 'Tests',
      ...overrides,
    }),
  );

export const anAssignment = (overrides: Partial<AssignmentInput> = {}) =>
  unwrap(
    createAssignment({
      id: 'assignment-1' as AssignmentId,
      schoolId,
      classId,
      categoryId: 'category-1' as GradeCategoryId,
      title: 'Quiz 1',
      ...overrides,
    }),
  );

export const aGrade = (overrides: Partial<GradeInput> = {}) =>
  unwrap(
    createGrade({
      id: 'grade-1' as GradeId,
      schoolId,
      studentId: 'student-1' as StudentId,
      assignmentId: 'assignment-1' as AssignmentId,
      status: 'graded',
      score: 80,
      maxPoints: 100,
      source: 'manual',
      gradedBy: teacherId,
      ...overrides,
    }),
  );

export const aReportCardComment = (
  overrides: Partial<ReportCardCommentInput> = {},
): ReportCardComment => {
  const comment = unwrap(
    writeReportCardComment({
      id: 'comment-1' as ReportCardCommentId,
      schoolId,
      classId,
      studentId: 'student-1' as StudentId,
      text: 'Works hard and helps others.',
      writtenBy: teacherId,
      ...overrides,
    }),
  );
  if (comment === null) throw new Error('A report card comment fixture needs text');
  return comment;
};

export const aSubmission = (overrides: Partial<SubmissionInput> = {}) =>
  unwrap(
    createSubmission({
      id: 'submission-1' as SubmissionId,
      schoolId,
      assignmentId: 'assignment-1' as AssignmentId,
      studentId: 'student-1' as StudentId,
      answers: {},
      submittedAt: new Date('2026-09-18T14:00:00Z'),
      maxPoints: 100,
      ...overrides,
    }),
  );

export const anAttendanceSession = (overrides: Partial<AttendanceSessionInput> = {}) =>
  unwrap(
    openAttendanceSession({
      id: 'attendance-1' as AttendanceSessionId,
      schoolId,
      classId,
      date: '2026-09-14',
      roster: ['student-1' as StudentId],
      ...overrides,
    }),
  );

export const aGame = (overrides: Partial<GameInput> = {}) =>
  unwrap(
    createGame(
      {
        id: 'game-1' as GameId,
        schoolId,
        teacherId,
        title: 'Planets',
        mode: 'quiz',
        content: sampleGameContent.questions,
        createdAt: new Date('2026-11-01T12:00:00Z'),
        ...overrides,
      },
      defaultGameModes,
    ),
  );

export const aSubscription = (overrides: Partial<TrialInput> = {}) =>
  unwrap(
    startTrial({
      id: 'subscription-1' as SubscriptionId,
      schoolId,
      ownerId: teacherId,
      planId: 'individual_monthly',
      now: new Date('2026-09-01T00:00:00Z'),
      ...overrides,
    }),
  );

export const aContentRequest = (
  overrides: Partial<Parameters<typeof createContentRequest>[0]> = {},
) =>
  unwrap(
    createContentRequest({
      type: 'worksheet',
      subject: 'math',
      grade: '4',
      topic: 'Equivalent fractions',
      language: 'en',
      ...overrides,
    }),
  );

export const aGeneration = (overrides: Partial<AiGeneration> = {}): AiGeneration => ({
  ...unwrap(
    createGeneration({
      id: 'gen-1' as GenerationId,
      schoolId,
      teacherId,
      request: aContentRequest(),
      content: ['# Worksheet', '', '1. Compare 1/2 and 2/4: ___'].join('\n'),
      createdAt: new Date('2026-10-30T12:00:00Z'),
    }),
  ),
  ...overrides,
});

export const aPresentation = (overrides: Partial<Presentation> = {}): Presentation => ({
  ...unwrap(
    createPresentation({
      id: 'pres-1' as PresentationId,
      schoolId,
      teacherId,
      name: 'Plants',
      topic: 'Parts of a plant',
      subject: 'science',
      grade: '3',
      slides: [
        { layout: 'title', title: 'Plants', subtitle: 'Grade 3 science', emoji: '🌱' },
        { layout: 'content', title: 'Parts', bullets: ['Roots', 'Stem', 'Leaves'] },
      ],
      now: new Date('2026-10-30T12:00:00Z'),
    }),
  ),
  ...overrides,
});

export const aRubric = (overrides: Partial<Rubric> = {}): Rubric => ({
  ...unwrap(
    createRubric({
      id: 'rubric-1' as RubricId,
      schoolId,
      teacherId,
      title: 'Lab report',
      subject: 'science',
      grade: '6',
      levels: [
        { label: 'Excellent', points: 4 },
        { label: 'Needs work', points: 1 },
      ],
      criteria: [{ name: 'Method', descriptors: ['Every step clear', 'Steps missing'] }],
      now: new Date('2026-11-01T12:00:00Z'),
    }),
  ),
  ...overrides,
});

export const aSubPacket = (overrides: Partial<SubPacket> = {}): SubPacket => ({
  ...unwrap(
    createSubPacket({
      classId,
      schoolId,
      mainOfficeExt: 'Ext. 100',
      nurseExt: 'Ext. 105',
      dailyRoutines: 'Line up at 8:00',
    }),
  ),
  ...overrides,
});

export const anAttachment = (overrides: Partial<Attachment> = {}): Attachment => ({
  ...unwrap(
    createAttachment({
      id: 'attachment-1' as AttachmentId,
      schoolId,
      assignmentId: 'assignment-1' as AssignmentId,
      name: 'worksheet.pdf',
      contentType: 'application/pdf',
      size: 2048,
    }),
  ),
  ...overrides,
});

export const aGamePlay = (overrides: Partial<GamePlay> = {}): GamePlay =>
  unwrap(
    createGamePlay({
      id: 'play-1' as GamePlayId,
      schoolId,
      gameId: 'game-1' as GameId,
      classId,
      studentId: 'student-1' as StudentId,
      mode: 'quiz',
      seed: 7,
      score: 3,
      total: 4,
      durationMs: 45_000,
      playedAt: new Date('2026-11-01T10:00:00Z'),
      missed: [1],
      ...overrides,
    }),
  );

export const aGameHomework = (overrides: Partial<GameHomework> = {}): GameHomework =>
  unwrap(
    createGameHomework({
      id: 'homework-1' as GameHomeworkId,
      schoolId,
      gameId: 'game-1' as GameId,
      classId,
      teacherId,
      assignedAt: new Date('2026-12-14T15:00:00Z'),
      dueAt: new Date('2026-12-18T19:00:00Z'),
      ...overrides,
    }),
  );

export const aLiveSession = (overrides: Partial<LiveSessionInput> = {}): LiveSession =>
  unwrap(
    createLiveSession({
      id: 'live-1' as LiveSessionId,
      schoolId,
      teacherId,
      gameId: 'game-1' as GameId,
      classId,
      kind: 'live',
      mode: 'quiz',
      pin: '482913',
      seed: 11,
      questionCount: 4,
      questionSeconds: 20,
      createdAt: new Date('2026-11-04T10:00:00Z'),
      ...overrides,
    }),
  );

export const aLivePlayer = (overrides: Partial<LivePlayer> = {}): LivePlayer => ({
  ...unwrap(
    joinPlayer({
      id: 'player-1' as LivePlayerId,
      schoolId,
      sessionId: 'live-1' as LiveSessionId,
      studentId: 'student-1' as StudentId,
      firstName: 'Ana',
      tokenHash: 'hash-player-1',
      joinedAt: new Date('2026-11-04T10:01:00Z'),
    }),
  ),
  ...overrides,
});

export const aLiveAnswer = (overrides: Partial<LiveAnswer> = {}): LiveAnswer => ({
  schoolId,
  sessionId: 'live-1' as LiveSessionId,
  playerId: 'player-1' as LivePlayerId,
  question: 0,
  prompt: 'Which is the largest planet?',
  choice: 1,
  text: null,
  value: null,
  correct: true,
  scored: true,
  ms: 4000,
  points: 900,
  ...overrides,
});

export const aStudentLink = (overrides: Partial<StudentLink> = {}): StudentLink => ({
  ...createStudentLink({
    id: 'link-1' as StudentLinkId,
    schoolId,
    classId,
    studentId: 'student-1' as StudentId,
    tokenHash: 'hash-1',
    expiresAt: new Date('2027-01-31T00:00:00Z'),
  }),
  ...overrides,
});

export const aClassroomConnection = (
  overrides: Partial<ClassroomConnection> = {},
): ClassroomConnection => ({
  ...connectClassroom({
    schoolId,
    teacherId,
    encryptedRefreshToken: 'sealed-1',
    connectedAt: new Date('2026-09-01T12:00:00Z'),
  }),
  ...overrides,
});

export const aCalendarFeed = (overrides: Partial<CalendarFeed> = {}): CalendarFeed => ({
  schoolId,
  teacherId,
  tokenHash: 'hash-1',
  createdAt: new Date('2026-09-01T12:00:00Z'),
  ...overrides,
});

export const aCanvaConnection = (overrides: Partial<CanvaConnection> = {}): CanvaConnection => ({
  ...connectCanva({
    schoolId,
    teacherId,
    encryptedRefreshToken: 'sealed-1',
    connectedAt: new Date('2026-09-01T12:00:00Z'),
  }),
  ...overrides,
});

export const aMicrosoftConnection = (
  overrides: Partial<MicrosoftConnection> = {},
): MicrosoftConnection => ({
  ...connectMicrosoft({
    schoolId,
    teacherId,
    encryptedRefreshToken: 'sealed-1',
    teams: false,
    connectedAt: new Date('2026-09-01T12:00:00Z'),
  }),
  ...overrides,
});

/** A valid lesson; its checks' right answers are options 1, 0 and 1. */
export const aLearningLesson = (
  n = 1,
  overrides: Partial<LearningLesson> = {},
): LearningLesson => ({
  title: `Comparing fractions, part ${String(n)}`,
  objective: `Compare fractions with like denominators (${String(n)})`,
  minutes: 15,
  content: 'A fraction names part of a whole. When the bottom numbers match, compare the tops.',
  checks: [
    { prompt: `Which is larger: 3/8 or 5/8? (${String(n)})`, options: ['3/8', '5/8'], answer: 1 },
    { prompt: `Which is smaller: 1/4 or 3/4? (${String(n)})`, options: ['1/4', '3/4'], answer: 0 },
    { prompt: `Is 2/6 less than 4/6? (${String(n)})`, options: ['No', 'Yes'], answer: 1 },
  ],
  ...overrides,
});

/** A draft path for student-1 in math; pass `status` and `assignedAt` for an assigned one. */
export const aLearningPath = (
  overrides: Partial<LearningPathInput> & Partial<Pick<LearningPath, 'status' | 'assignedAt'>> = {},
): LearningPath => {
  const { status, assignedAt, ...input } = overrides;
  return {
    ...unwrap(
      createLearningPath({
        id: 'path-1' as LearningPathId,
        schoolId,
        teacherId,
        studentId: 'student-1' as StudentId,
        classId,
        subject: 'math',
        grade: '4',
        language: 'en',
        level: 3,
        title: 'Fractions, step by step',
        description: 'Comparing and ordering fractions.',
        lessons: [aLearningLesson(1), aLearningLesson(2), aLearningLesson(3)],
        createdAt: new Date('2026-11-04T10:00:00Z'),
        ...input,
      }),
    ),
    ...(status === undefined ? {} : { status }),
    ...(assignedAt === undefined ? {} : { assignedAt }),
  };
};

export const aLessonAttempt = (overrides: Partial<LessonAttempt> = {}): LessonAttempt => ({
  id: 'attempt-1' as LessonAttemptId,
  schoolId,
  pathId: 'path-1' as LearningPathId,
  studentId: 'student-1' as StudentId,
  lesson: 0,
  answers: [1, 0, 1],
  score: 2,
  total: 3,
  at: new Date('2026-11-04T11:00:00Z'),
  ...overrides,
});

export const aPortalLink = (overrides: Partial<PortalLink> = {}): PortalLink => ({
  ...createPortalLink({
    id: 'portal-1' as PortalLinkId,
    schoolId,
    classId,
    studentId: 'student-1' as StudentId,
    tokenHash: 'portal-hash-1',
    sentTo: null,
    expiresAt: new Date('2027-01-31T00:00:00Z'),
  }),
  ...overrides,
});

/** A course system registered for LTI launches (the shape the domain checks). */
export const anLtiPlatform = (overrides: Partial<LtiPlatform> = {}): LtiPlatform => ({
  id: 'lti-platform-1' as LtiPlatformId,
  schoolId,
  name: 'Lincoln Canvas',
  issuer: 'https://lms.example.edu',
  clientId: 'client-1',
  deploymentIds: ['deployment-1'],
  authLoginUrl: 'https://lms.example.edu/authorize',
  authTokenUrl: 'https://lms.example.edu/token',
  jwksUrl: 'https://lms.example.edu/jwks',
  createdAt: new Date('2026-11-01T12:00:00Z'),
  ...overrides,
});

export const anAnnouncement = (overrides: Partial<AnnouncementInput> = {}) =>
  unwrap(
    createAnnouncement({
      id: 'announcement-1' as AnnouncementId,
      schoolId,
      classId: null,
      authorId: teacherId,
      title: 'Picture day',
      body: 'Wear your best smile.',
      emailFamilies: false,
      postedAt: new Date('2026-11-30T14:00:00Z'),
      ...overrides,
    }),
  );

export const aSchoolEvent = (overrides: Partial<SchoolEventInput> = {}) =>
  unwrap(
    createSchoolEvent({
      id: 'event-1' as SchoolEventId,
      schoolId,
      kind: 'no_school',
      title: 'Thanksgiving',
      startDate: '2026-11-26',
      endDate: '2026-11-27',
      notes: null,
      createdBy: teacherId,
      ...overrides,
    }),
  );

/** class-1's unshared family card on a fractions standard, in English. */
export const aFamilyCard = (overrides: Partial<FamilyCard> = {}): FamilyCard => ({
  ...newFamilyCard(
    {
      id: 'card-1' as FamilyCardId,
      schoolId,
      classId,
      standard: 'CCSS.Math.Content.4.NF.A.2',
      language: 'en',
    },
    {
      title: 'Comparing fractions',
      meaning: 'Your child is learning to tell which of two fractions is bigger.',
      steps: ['Cut one sandwich into 4 and one into 8.', 'Ask: is 3/4 or 3/8 more to eat?'],
      minutes: 10,
    },
    new Date('2026-12-17T15:00:00Z'),
  ),
  ...overrides,
});

/** Class-1's study helper, turned on at 20 questions a day, in Puerto Rico time. */
export const someHelperSettings = (
  overrides: Partial<StudyHelperSettings> = {},
): StudyHelperSettings => ({
  ...newHelperSettings({
    schoolId,
    classId,
    timeZone: 'America/Puerto_Rico',
    now: new Date('2026-12-17T15:00:00Z'),
  }),
  enabled: true,
  ...overrides,
});

/** A question student-1 asked the study helper, still waiting for its reply. */
export const aHelperTurn = (overrides: Partial<StudyHelperTurn> = {}): StudyHelperTurn => ({
  ...newHelperTurn({
    id: 'turn-1' as StudyHelperTurnId,
    schoolId,
    classId,
    studentId: 'student-1' as StudentId,
    standard: 'CCSS.Math.Content.3.NF.A.1',
    message: 'Why is 1/2 bigger than 1/3?',
    language: 'en',
    now: new Date('2026-12-17T15:00:00Z'),
  }),
  ...overrides,
});

/** Supports and interests a teacher set for student-1. */
export const aStudentProfile = (overrides: Partial<StudentProfile> = {}): StudentProfile => ({
  id: 'student-1' as StudentId,
  schoolId,
  supports: ['extra_time', 'visuals'],
  interests: ['Baseball'],
  shared: ['visuals'],
  updatedAt: new Date('2026-12-17T15:00:00Z'),
  ...overrides,
});

/** Something teacher-1 saw student-1 do while reading, with what they tried. */
export const anObservation = (overrides: Partial<Observation> = {}): Observation => ({
  id: 'observation-1' as ObservationId,
  schoolId,
  studentId: 'student-1' as StudentId,
  authorId: teacherId,
  seenOn: '2026-12-15' as LocalDate,
  sightings: ['loses_place', 'reads_slowly'],
  setting: 'small_group',
  detail: 'Skipped two lines on page 4.',
  tried: 'reading_ruler',
  helped: 'some',
  writtenAt: new Date('2026-12-15T15:00:00Z'),
  ...overrides,
});

/** An approved plan for class-1's reteach group on a fractions standard, by teacher-1. */
export const aSupportPlan = (
  overrides: Partial<SupportPlanFacts> = {},
  edits: Partial<SupportPlanEdits> = {},
): SupportPlan =>
  unwrap(
    createSupportPlan(
      {
        id: 'plan-1' as SupportPlanId,
        schoolId,
        classId,
        teacherId,
        standard: 'CCSS.Math.Content.4.NF.A.2',
        level: 'reteach',
        students: ['student-1' as StudentId],
        approvedAt: new Date('2026-12-16T15:00:00Z'),
        baseline: { 'student-1': 35 },
        ...overrides,
      },
      {
        goal: 'Compare two fractions with different denominators',
        strategy: 'Fraction strips first, then benchmarks such as 1/2.',
        activities: [
          { text: 'Build both fractions with strips', minutes: 10 },
          { text: 'Sort cards: greater or less than 1/2', minutes: 15 },
        ],
        materials: ['worksheet', 'quiz'],
        check: 'A 5-question quiz on comparing fractions',
        reviewDate: '2026-12-30',
        supports:
          overrides.level === 'demonstrated'
            ? []
            : [
                {
                  support: 'number_line',
                  students: [...(overrides.students ?? ['student-1'])].slice(0, 1),
                },
              ],
        ...edits,
      },
      '2026-12-16' as LocalDate,
    ),
  );

/** A real-world project's words, as the AI drafts them. */
export const someProjectContent = (overrides: Partial<ProjectContent> = {}): ProjectContent => ({
  title: 'Rebuild the corner store',
  scenario: 'After the storm, the corner store needs new shelves. Plan them with fractions.',
  days: [['Measure the shelves'], ['Split each shelf into equal parts'], ['Present the plan']],
  materials: ['Ruler', 'Grid paper'],
  deliverables: ['Draw your shelf plan and explain each fraction.', 'What would you change?'],
  criteria: [
    { name: 'Fractions', descriptors: ['All exact', 'Mostly exact', 'Some errors', 'Many errors'] },
    { name: 'Explaining', descriptors: ['Clear', 'Mostly clear', 'Unclear', 'Missing'] },
  ],
  ...overrides,
});

/** Class-1's draft project on 3.NF.A.1, asked for by teacher-1. */
export const aProject = (overrides: Partial<Project> = {}): Project => ({
  ...newProject(
    {
      id: 'project-1' as ProjectId,
      schoolId,
      classId,
      ownerId: 'teacher-1' as UserId,
      standards: ['3.NF.A.1'],
      angle: 'our town after the storm',
      language: 'en',
    },
    someProjectContent(),
    new Date('2026-12-18T15:00:00Z'),
  ),
  ...overrides,
});

/** The growth coach's reply, as the AI writes it. */
export const someCoaching = (overrides: Partial<Coaching> = {}): Coaching => ({
  strengths: ['You noticed where students got stuck.'],
  strategies: [
    { name: 'Think-pair-share', how: 'Give pairs a minute to talk before anyone answers.' },
    { name: 'Exit ticket', how: 'End with one question that shows who has it.' },
  ],
  nextStep: 'Try one exit ticket in your next lesson.',
  ...overrides,
});

/** A review of a lesson plan, every criterion strong except checks for understanding. */
export const someReviewContent = (overrides: Partial<ReviewContent> = {}): ReviewContent => ({
  summary: 'A clear, well-paced plan.',
  items: reviewCriteria.map((criterion) => ({
    criterion,
    rating: criterion === 'checks' ? ('improve' as const) : ('strong' as const),
    note: `Notes on ${criterion}.`,
    suggestion: criterion === 'checks' ? 'Add a quick check halfway through.' : null,
  })),
  ...overrides,
});

const growthOwner = { schoolId, ownerId: 'teacher-1' as UserId };
const growthDay = new Date('2026-12-18T15:00:00Z');

export const aGrowthGoal = (overrides: Partial<GrowthGoal> = {}): GrowthGoal => ({
  ...unwrap(
    newGoal(
      { id: 'goal-1' as GrowthGoalId, ...growthOwner },
      { title: 'Ask more open questions', focus: 'questioning', targetDate: '2027-01-29' },
      0,
      growthDay,
    ),
  ),
  ...overrides,
});

/** A reflection the coach answered. */
export const aReflection = (overrides: Partial<Reflection> = {}): Reflection => ({
  ...unwrap(
    withCoaching(
      unwrap(
        newReflection(
          {
            id: 'reflection-1' as ReflectionId,
            ...growthOwner,
            lessonPlanId: null,
            goalId: null,
            language: 'en',
          },
          { wentWell: 'The hook worked.', didnt: 'Group work ran long.', tryNext: 'A timer.' },
          growthDay,
        ),
      ),
      someCoaching(),
      growthDay,
    ),
  ),
  ...overrides,
});

export const aMaterialReview = (overrides: Partial<MaterialReview> = {}): MaterialReview => ({
  ...unwrap(
    newMaterialReview(
      {
        id: 'review-1' as MaterialReviewId,
        ...growthOwner,
        lessonPlanId: 'plan-1' as LessonPlanId,
        planTitle: 'Fractions week',
        language: 'en',
        createdAt: growthDay,
      },
      someReviewContent(),
    ),
  ),
  ...overrides,
});

const pilotDay = new Date('2026-12-18T15:00:00Z');

/** A running pilot over the whole school, from 11 December 2026 to 19 January 2027. */
export const aPilot = (overrides: Partial<Pilot> = {}): Pilot => ({
  ...unwrap(
    newPilot(
      { id: 'pilot-1' as PilotId, schoolId },
      {
        name: 'Winter pilot',
        startDate: '2026-12-11',
        endDate: '2027-01-19',
        classIds: [],
        goals: [
          { kind: 'mastery', target: '70' },
          { kind: 'attendance', target: '' },
        ],
      },
      { today: '2026-12-18' as LocalDate, running: false, schoolClasses: [] },
      pilotDay,
    ),
  ),
  ...overrides,
});

export const somePilotReport: PilotReport = {
  before: { from: '2026-11-01' as LocalDate, to: '2026-12-10' as LocalDate },
  after: { from: '2026-12-11' as LocalDate, to: '2027-01-19' as LocalDate },
  classes: [{ id: 'class-1' as ClassId, name: 'Math 3A', teacher: 'Ana Ruiz' }],
  measures: [
    { kind: 'mastery', target: 70, before: 52, after: 71, change: 19, met: true },
    { kind: 'attendance', target: null, before: 93, after: null, change: null, met: null },
  ],
};

/** A pilot that finished on 20 January 2027 with its report frozen. */
export const aFinishedPilot = (overrides: Partial<Pilot> = {}): Pilot => ({
  ...unwrap(finishPilot(aPilot(), somePilotReport, new Date('2027-01-20T15:00:00Z'))),
  ...overrides,
});

/** A fall impact report, its numbers as published; every kind of value appears once. */
export const someImpactContent: ImpactContent = {
  schoolName: 'Escuela Luna',
  title: 'Fall semester',
  before: { from: '2026-04-15' as LocalDate, to: '2026-08-16' as LocalDate },
  during: { from: '2026-08-17' as LocalDate, to: '2026-12-18' as LocalDate },
  everyClass: false,
  classes: [{ id: 'class-1' as ClassId, name: 'Math 3A', teacher: 'Ana Ruiz' }],
  measures: [
    { kind: 'mastery', target: null, before: 40, after: 55, change: 15, met: null },
    { kind: 'attendance', target: null, before: null, after: 93.5, change: null, met: null },
  ],
  support: {
    approved: 4,
    checked: 3,
    outcomes: { worked: 2, partly: 1, not_worked: 1 },
    compared: 3,
    movedUp: null,
    averageChange: null,
  },
  approvals: [{ action: 'ai_grade_approved', approvals: 12 }],
  timeSaved: {
    minutes: 36,
    items: [{ action: 'ai_grade_approved', units: 12, minutesEach: 3, minutes: 36 }],
  },
  pilots: [
    {
      name: 'Winter pilot',
      startDate: '2026-10-01' as LocalDate,
      endDate: '2026-11-30' as LocalDate,
      measures: [{ kind: 'mastery', target: 70, before: 52, after: 61, change: 9, met: false }],
      lesson: null,
    },
  ],
};

/** An impact report published on 19 December 2026, not shared. */
export const anImpactReport = (overrides: Partial<ImpactReport> = {}): ImpactReport => ({
  ...publishImpactReport(
    { id: 'impact-1' as ImpactReportId, schoolId },
    someImpactContent,
    'ab12cd34ef56aa77ab12cd34ef56aa77ab12cd34ef56aa77ab12cd34ef56aa77',
    new Date('2026-12-19T15:00:00Z'),
  ),
  ...overrides,
});

const shareDay = new Date('2026-12-19T15:00:00Z');

/** Teacher-1's lesson plan, shared with their school. */
export const aSharedResource = (overrides: Partial<SharedResource> = {}): SharedResource => ({
  ...newSharedResource(
    {
      id: 'share-1' as SharedResourceId,
      schoolId,
      teacherId,
      authorName: 'Ana Rivera',
      sourceId: 'plan-1',
    },
    {
      title: 'Fractions week',
      summary: 'Five days on naming fractions.',
      subject: 'math',
      grade: '3',
      language: 'en',
      audience: 'school',
    },
    planShare(aLessonPlan()),
    shareDay,
  ),
  ...overrides,
});

/** Teacher-2's report that share-1 shows student information. */
export const aResourceReport = (overrides: Partial<ResourceReport> = {}): ResourceReport => ({
  ...unwrap(
    newReport({
      id: 'report-1' as ResourceReportId,
      reporter: { id: 'teacher-2' as UserId, schoolId },
      resource: aSharedResource(),
      reason: 'student_info',
      now: shareDay,
    }),
  ),
  ...overrides,
});

/** An approved version of assignment-1, by teacher-1, for one student. */
export const anAssignmentVersion = (
  overrides: Partial<AssignmentVersion> = {},
): AssignmentVersion => ({
  id: 'version-1' as AssignmentVersionId,
  schoolId,
  assignmentId: 'assignment-1' as AssignmentId,
  areas: ['reading', 'attention'],
  text: {
    instructions: '1. [ ] Read each question.\n2. [ ] Answer it.',
    questions: [
      {
        id: 'q-1' as QuestionId,
        prompt: 'Which **planet** is closest to the Sun?',
        instructions: 'Pick one answer.',
        options: ['Mercury', 'Venus', 'Mars'],
      },
    ],
  },
  studentIds: ['student-1' as StudentId],
  sourceKey: 'abc123',
  approvedBy: teacherId,
  approvedAt: new Date('2026-12-21T15:00:00Z'),
  ...overrides,
});

/** An approved version of game-1, by teacher-1, for one student. */
export const aGameVersion = (overrides: Partial<GameVersion> = {}): GameVersion => ({
  id: 'game-version-1' as GameVersionId,
  schoolId,
  gameId: 'game-1' as GameId,
  areas: ['reading'],
  text: { items: [{ index: 0, text: 'Which **planet** is closest to the Sun?', options: [] }] },
  studentIds: ['student-1' as StudentId],
  sourceKey: 'abc123',
  approvedBy: teacherId,
  approvedAt: new Date('2026-12-21T15:00:00Z'),
  ...overrides,
});

export const aCourseLesson = (overrides: Partial<CourseLesson> = {}): CourseLesson => ({
  ...emptyLesson('lesson-a' as CourseLessonId, {
    title: 'What a fraction is',
    objective: 'Name the parts of a fraction',
    standards: ['3.NF.A.1'],
    parts: [
      { id: 'part-1', kind: 'text', text: 'A **fraction** names equal parts of a whole.' },
      {
        id: 'part-2',
        kind: 'picture',
        picture: {
          id: 'picture-1',
          figure: {
            kind: 'diagram',
            diagram: { kind: 'fraction', shape: 'circle', fractions: [{ shaded: 3, parts: 4 }] },
          },
          alt: 'A circle in 4 equal parts, 3 of them shaded',
          caption: null,
          credit: null,
        },
      },
    ],
    checks: [
      { prompt: 'How much is shaded?', options: ['3/4', '1/4'], answer: 0, picture: null },
      { prompt: 'How many equal parts are there?', options: ['3', '4'], answer: 1, picture: null },
    ],
  }),
  ready: true,
  ...overrides,
});

export const aCourse = (overrides: Partial<Course> = {}): Course => ({
  id: 'course-1' as CourseId,
  schoolId,
  teacherId,
  title: 'Fractions for grade 3',
  description: 'Equal parts of a whole.',
  subject: 'math',
  grade: '3',
  language: 'en',
  standardsList: 'common_core',
  standardsCourse: null,
  inOrder: false,
  units: [{ id: 'unit-1' as CourseUnitId, title: 'Unit 1', lessons: [aCourseLesson()] }],
  classIds: [classId],
  createdAt: new Date('2027-01-04T12:00:00Z'),
  updatedAt: new Date('2027-01-05T12:00:00Z'),
  ...overrides,
});

export const aCourseAttempt = (overrides: Partial<CourseAttempt> = {}): CourseAttempt => ({
  id: 'attempt-1' as CourseAttemptId,
  schoolId,
  courseId: 'course-1' as CourseId,
  lessonId: 'lesson-a' as CourseLessonId,
  studentId: 'student-1' as StudentId,
  answers: [0, 1],
  score: 2,
  total: 2,
  at: new Date('2027-01-07T12:00:00Z'),
  ...overrides,
});

/** What the AI writes for a lesson: a reading, a diagram, a scene to illustrate and questions. */
export const someLessonWriting = (overrides: Partial<LessonWriting> = {}): LessonWriting => ({
  parts: [
    { kind: 'text', text: 'A fraction names equal parts of a whole.' },
    {
      kind: 'picture',
      picture: {
        figure: {
          kind: 'diagram',
          diagram: { kind: 'fraction', shape: 'bar', fractions: [{ shaded: 1, parts: 2 }] },
        },
        alt: 'A bar in 2 equal parts, 1 of them shaded',
        caption: null,
      },
    },
    {
      kind: 'picture',
      picture: {
        figure: { kind: 'wanted', scene: 'Two friends sharing a pizza in equal slices' },
        alt: 'Two friends share a pizza',
        caption: 'Everyone gets the same amount.',
      },
    },
  ],
  checks: [
    { prompt: 'Which one is one half?', options: ['1/2', '1/3'], answer: 0 },
    { prompt: 'What does the bottom number count?', options: ['All the parts', 'One'], answer: 0 },
    { prompt: 'Are the parts equal?', options: ['Yes', 'No'], answer: 0 },
  ],
  ...overrides,
});
