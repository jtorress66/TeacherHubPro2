import type { Kysely } from 'kysely';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type {
  Email,
  AssignmentId,
  AttendanceSessionId,
  ClassId,
  GameId,
  GradeCategoryId,
  GradeId,
  ReportCardCommentId,
  ResourceReportId,
  SchoolId,
  SharedResourceId,
  SemesterId,
  StudentId,
  SubmissionId,
  SubscriptionId,
  UserId,
} from '@thp/domain';
import { coursePictureKey } from '@thp/domain';
import {
  aClass,
  aGame,
  aResourceReport,
  aSharedResource,
  aGrade,
  aGradeCategory,
  anAssignment,
  anAttendanceSession,
  aSemester,
  aStudent,
  aSubmission,
  aSubscription,
  aUser,
  attendanceLookupContract,
  ltiPlacementRepositoryContract,
  classRepositoryContract,
  deletableContract,
  assignmentLookupContract,
  aReportCardComment,
  fileStoreContract,
  gradebookGradeContract,
  jobQueueContract,
  plannerRepositoryContract,
  assistantRepositoryContract,
  assignmentRepositoryContract,
  canvaConnectionRepositoryContract,
  calendarFeedRepositoryContract,
  ltiRepositoryContract,
  ltiRosterRepositoryContract,
  toolJwtSignerContract,
  toolKeyStoreContract,
  FakeSecretCipher,
  FixedClock,
  SequentialTokenGenerator,
  microsoftConnectionRepositoryContract,
  student360RepositoryContract,
  classMapRepositoryContract,
  standardsScheduleRepositoryContract,
  observationRepositoryContract,
  prepBatchRepositoryContract,
  adminContract,
  accountProtectionContract,
  marketingContract,
  rateLimiterContract,
  usedTicketRepositoryContract,
  referralRepositoryContract,
  curriculumGuideRepositoryContract,
  schoolStandardsRepositoryContract,
  announcementRepositoryContract,
  schoolEventRepositoryContract,
  lunchMenuRepositoryContract,
  schoolDocumentRepositoryContract,
  returnedFormRepositoryContract,
  consentRepositoryContract,
  progressReportRepositoryContract,
  schoolNamesContract,
  returnedFormsParentDocument,
  familyMessageRepositoryContract,
  admissionSettingsRepositoryContract,
  applicationRepositoryContract,
  studentContactsRepositoryContract,
  approvalLogReaderContract,
  auditLogContract,
  gameHomeworkRepositoryContract,
  supportPlanRepositoryContract,
  assignmentVersionRepositoryContract,
  gameVersionRepositoryContract,
  studentProfileRepositoryContract,
  familyCardRepositoryContract,
  studyHelperContract,
  projectRepositoryContract,
  courseRepositoryContract,
  courseAiLedgerContract,
  aCourse,
  aCourseAttempt,
  aCourseLesson,
  growthRepositoryContract,
  recordViewLogContract,
  impactReportRepositoryContract,
  pilotRepositoryContract,
  resourceReportRepositoryContract,
  sharedResourceRepositoryContract,
  gamePlayRepositoryContract,
  liveRepositoryContract,
  lessonRepositoryContract,
  learningRepositoryContract,
  mailerContract,
  portalRepositoryContract,
  SequentialIdGenerator,
  batchFindableContract,
  gradeRepositoryContract,
  reportCardCommentContract,
  passwordCredentialRepositoryContract,
  schoolRepositoryContract,
  scopedRepositoryContract,
  semesterRepositoryContract,
  sessionRepositoryContract,
  studentRepositoryContract,
  subscriptionLookupContract,
  userLookupContract,
} from '@thp/testing';
import {
  createPostgresRepositories,
  PostgresFileStore,
  PostgresJobQueue,
  PostgresToolKeyStore,
} from '../../src/postgres/index.ts';
import { up as repairPracticePictures } from '../../src/postgres/migrations/0104_practice_pictures.ts';
import { up as correctBlogPositioning } from '../../src/postgres/migrations/0105_blog_positioning.ts';
import { up as moveHomeschoolPosts } from '../../src/postgres/migrations/0106_blog_homeschooling.ts';
import { LocalMailer } from '../../src/mail/local-mailer.ts';
import { connect, parentsFor, resetWith, schoolA, schoolB, type Parent } from './test-db.ts';

const db = connect();
const repos = createPostgresRepositories(db);
afterAll(() => db.destroy());

/** Runs contract suites on a clean database seeded with the parents they reference. */
function withParents(parents: readonly Parent[], register: () => void): void {
  describe(`with parents: ${parents.join(', ') || 'none'}`, () => {
    beforeEach(() => resetWith(db, parents));
    register();
  });
}

withParents(parentsFor.assistant, () => {
  assistantRepositoryContract('Postgres', () => ({
    generations: repos.generations,
    presentations: repos.presentations,
    rubrics: repos.rubrics,
    subPackets: repos.subPackets,
  }));
});

withParents(parentsFor.grading, () => {
  assignmentRepositoryContract('Postgres', () => ({
    submissions: repos.submissions,
    attachments: repos.attachments,
    studentLinks: repos.studentLinks,
    classroomConnections: repos.classroomConnections,
    formsExports: repos.formsExports,
  }));
  canvaConnectionRepositoryContract('Postgres', () => repos.canvaConnections);
  microsoftConnectionRepositoryContract('Postgres', () => repos.microsoftConnections);
});

withParents(parentsFor.teacher, () => {
  calendarFeedRepositoryContract('Postgres', () => repos.calendarFeeds);
});

withParents(['schools', 'teacher', 'class', 'students'], () => {
  progressReportRepositoryContract('PostgresProgressReportRepository', () =>
    Promise.resolve(repos.progressReports),
  );
  consentRepositoryContract('PostgresConsentRequestRepository', () =>
    Promise.resolve({ requests: repos.consentRequests, answers: repos.consentAnswers }),
  );
});

withParents(parentsFor.accounts, () => {
  referralRepositoryContract('PostgresReferralRepository', () => repos.referrals);
});

withParents(parentsFor.teacher, () => {
  curriculumGuideRepositoryContract(
    'PostgresCurriculumGuideRepository',
    () => repos.curriculumGuides,
  );
  schoolStandardsRepositoryContract(
    'PostgresSchoolStandardsRepository',
    () => repos.schoolStandards,
  );
});

withParents(parentsFor.rosters, () => {
  classMapRepositoryContract('Postgres', () => repos.classMaps);
  standardsScheduleRepositoryContract('Postgres', () => repos.standardsSchedules);
  announcementRepositoryContract('PostgresAnnouncementRepository', () => repos.announcements);
});

withParents(parentsFor.school, () => {
  schoolEventRepositoryContract('PostgresSchoolEventRepository', () => repos.schoolEvents);
});

withParents(parentsFor.school, () => {
  admissionSettingsRepositoryContract(
    'PostgresAdmissionSettingsRepository',
    () => repos.admissionSettings,
  );
  applicationRepositoryContract('PostgresApplicationRepository', () => repos.applications);
});

withParents(parentsFor.school, () => {
  lunchMenuRepositoryContract('PostgresLunchMenuRepository', () => repos.lunchMenus);
});

withParents(parentsFor.class, () => {
  schoolDocumentRepositoryContract('PostgresSchoolDocumentRepository', () => repos.schoolDocuments);
});

withParents(['schools', 'teacher', 'class', 'students'], () => {
  studentContactsRepositoryContract(
    'PostgresStudentContactsRepository',
    () => repos.studentContacts,
  );
});

withParents(['schools', 'teacher', 'class', 'students'], () => {
  familyMessageRepositoryContract('PostgresFamilyMessageRepository', () => repos.familyMessages);
});

withParents(['schools', 'teacher', 'class', 'students'], () => {
  returnedFormRepositoryContract('PostgresReturnedFormRepository', async () => {
    await repos.schoolDocuments.save(returnedFormsParentDocument());
    return repos.returnedForms;
  });
});

withParents(parentsFor.accounts, () => {
  ltiRepositoryContract('Postgres', () => ({
    platforms: repos.ltiPlatforms,
    nonces: repos.ltiNonces,
    userLinks: repos.ltiUserLinks,
  }));
});

withParents(parentsFor.accounts, () => {
  ltiPlacementRepositoryContract('Postgres', () => ({
    platforms: repos.ltiPlatforms,
    placements: repos.ltiPlacements,
  }));
});

withParents(parentsFor.ltiRosters, () => {
  ltiRosterRepositoryContract('Postgres', () => ({
    platforms: repos.ltiPlatforms,
    courses: repos.ltiCourses,
    studentLinks: repos.ltiStudentLinks,
    students: repos.students,
  }));
});

withParents(parentsFor.none, () => {
  schoolNamesContract('PostgresSchoolNames', () =>
    Promise.resolve({
      names: repos.schoolNames,
      schools: repos.schools,
      sampleSchools: repos.sampleSchools,
    }),
  );
});

withParents(parentsFor.none, () => {
  toolJwtSignerContract(
    'PostgresToolKeyStore',
    () =>
      new PostgresToolKeyStore(db, {
        cipher: new FakeSecretCipher(),
        tokens: new SequentialTokenGenerator(),
        clock: new FixedClock(new Date('2026-11-12T12:00:00Z')),
      }),
  );
});

withParents(parentsFor.none, () => {
  toolKeyStoreContract(
    'PostgresToolKeyStore',
    () =>
      new PostgresToolKeyStore(db, {
        cipher: new FakeSecretCipher(),
        tokens: new SequentialTokenGenerator(),
        clock: new FixedClock(new Date('2026-11-12T12:00:00Z')),
      }),
  );
});

withParents(parentsFor.none, () => {
  schoolRepositoryContract('PostgresSchoolRepository', () => repos.schools);
});

withParents(parentsFor.school, () => {
  scopedRepositoryContract('PostgresUserRepository', {
    make: () => repos.users,
    sample: (schoolId, id) => aUser({ schoolId, id: id as UserId, email: `${id}@mail.com` }),
    change: (user) => ({ ...user, name: 'Changed' }),
    lists: [{ name: 'listBySchool', call: (repo, schoolId) => repo.listBySchool(schoolId) }],
  });
  userLookupContract('PostgresUserRepository', () => repos.users);
  semesterRepositoryContract('PostgresSemesterRepository', () => repos.semesters);

  const semesters = {
    make: () => repos.semesters,
    sample: (schoolId: SchoolId, id: string) => aSemester({ schoolId, id: id as SemesterId }),
  };
  deletableContract('PostgresSemesterRepository', semesters);
  scopedRepositoryContract('PostgresSemesterRepository', {
    ...semesters,
    change: (semester) => ({ ...semester, isActive: true }),
    lists: [{ name: 'listBySchool', call: (repo, schoolId) => repo.listBySchool(schoolId) }],
  });
});

withParents(parentsFor.teacher, () => {
  const classes = {
    make: () => repos.classes,
    sample: (schoolId: SchoolId, id: string) => aClass({ schoolId, id: id as ClassId }),
  };
  scopedRepositoryContract('PostgresClassRepository', {
    ...classes,
    change: (cls) => ({ ...cls, name: 'Changed' }),
    lists: [
      {
        name: 'listByTeacher',
        call: (repo, schoolId, cls) => repo.listByTeacher(schoolId, cls.teacherId),
      },
    ],
  });
  deletableContract('PostgresClassRepository', classes);

  jobQueueContract(
    'PostgresJobQueue',
    () => new PostgresJobQueue(db, new SequentialIdGenerator('job')),
  );

  scopedRepositoryContract('PostgresSubscriptionRepository', {
    make: () => repos.subscriptions,
    sample: (schoolId, id) => aSubscription({ schoolId, id: id as SubscriptionId }),
    change: (subscription) => ({ ...subscription, status: 'canceled' as const }),
    lists: [{ name: 'listBySchool', call: (repo, schoolId) => repo.listBySchool(schoolId) }],
  });
  subscriptionLookupContract('PostgresSubscriptionRepository', () => repos.subscriptions);
});

withParents(parentsFor.accounts, () => {
  sessionRepositoryContract('PostgresSessionRepository', () => repos.sessions);
  passwordCredentialRepositoryContract(
    'PostgresPasswordCredentialRepository',
    () => repos.credentials,
  );
});

withParents(parentsFor.classes, () => {
  classRepositoryContract('PostgresClassRepository', () => repos.classes);
});

withParents(parentsFor.rosters, () => {
  studentRepositoryContract('PostgresStudentRepository', () => repos.students);
});

withParents(parentsFor.class, () => {
  const students = {
    make: () => repos.students,
    sample: (schoolId: SchoolId, id: string) => aStudent({ schoolId, id: id as StudentId }),
  };
  scopedRepositoryContract('PostgresStudentRepository', {
    ...students,
    change: (student) => ({ ...student, firstName: 'Changed' }),
    lists: [
      { name: 'listByClass', call: (repo, schoolId, s) => repo.listByClass(schoolId, s.classId) },
    ],
  });
  deletableContract('PostgresStudentRepository', students);

  const categories = {
    make: () => repos.gradeCategories,
    sample: (schoolId: SchoolId, id: string) =>
      aGradeCategory({ schoolId, id: id as GradeCategoryId }),
  };
  scopedRepositoryContract('PostgresGradeCategoryRepository', {
    ...categories,
    change: (category) => ({ ...category, weightPercent: 40 }),
    lists: [
      { name: 'listByClass', call: (repo, schoolId, c) => repo.listByClass(schoolId, c.classId) },
    ],
  });
  deletableContract('PostgresGradeCategoryRepository', categories);
});

withParents(parentsFor.category, () => {
  const assignments = {
    make: () => repos.assignments,
    sample: (schoolId: SchoolId, id: string) => anAssignment({ schoolId, id: id as AssignmentId }),
  };
  scopedRepositoryContract('PostgresAssignmentRepository', {
    ...assignments,
    change: (assignment) => ({ ...assignment, title: 'Changed' }),
    lists: [
      { name: 'listByClass', call: (repo, schoolId, a) => repo.listByClass(schoolId, a.classId) },
    ],
  });
  deletableContract('PostgresAssignmentRepository', assignments);
  batchFindableContract('PostgresAssignmentRepository', assignments);
  assignmentLookupContract('PostgresAssignmentRepository', () => repos.assignments);
});

withParents(parentsFor.attendance, () => {
  scopedRepositoryContract('PostgresAttendanceSessionRepository', {
    make: () => repos.attendanceSessions,
    sample: (schoolId, id) => anAttendanceSession({ schoolId, id: id as AttendanceSessionId }),
    change: (session) => ({ ...session, status: 'submitted' as const }),
    lists: [
      { name: 'listByClass', call: (repo, schoolId, s) => repo.listByClass(schoolId, s.classId) },
    ],
  });
  attendanceLookupContract('PostgresAttendanceSessionRepository', () => repos.attendanceSessions);
});

withParents(parentsFor.grading, () => {
  scopedRepositoryContract('PostgresGradeRepository', {
    make: () => repos.grades,
    sample: (schoolId, id) =>
      aGrade({ schoolId, id: id as GradeId, studentId: `student-${id}` as StudentId }),
    change: (grade) => ({ ...grade, score: 99 }),
    lists: [
      {
        name: 'listByStudent',
        call: (repo, schoolId, g) => repo.listByStudent(schoolId, g.studentId),
      },
      {
        name: 'listByAssignment',
        call: (repo, schoolId, g) => repo.listByAssignment(schoolId, g.assignmentId),
      },
    ],
  });
  gradeRepositoryContract('PostgresGradeRepository', () => repos.grades);
  gradebookGradeContract('PostgresGradeRepository', () => repos.grades);

  scopedRepositoryContract('PostgresReportCardCommentRepository', {
    make: () => repos.reportCardComments,
    sample: (schoolId, id) =>
      aReportCardComment({
        schoolId,
        id: id as ReportCardCommentId,
        studentId: `student-${id}` as StudentId,
      }),
    change: (comment) => ({ ...comment, text: 'Changed' }),
    lists: [
      { name: 'listByClass', call: (repo, schoolId, c) => repo.listByClass(schoolId, c.classId) },
    ],
  });
  reportCardCommentContract('PostgresReportCardCommentRepository', () => repos.reportCardComments);

  const submissions = {
    make: () => repos.submissions,
    sample: (schoolId: SchoolId, id: string) => aSubmission({ schoolId, id: id as SubmissionId }),
  };
  scopedRepositoryContract('PostgresSubmissionRepository', {
    ...submissions,
    change: (submission) => ({ ...submission, aiFailure: 'timeout' }),
    lists: [
      {
        name: 'listByAssignment',
        call: (repo, schoolId, s) => repo.listByAssignment(schoolId, s.assignmentId),
      },
    ],
  });
  batchFindableContract('PostgresSubmissionRepository', submissions);
});

// Plans may name a class, so both of school A's classes exist.
withParents(parentsFor.rosters, () => {
  plannerRepositoryContract('Postgres', () => ({
    plans: repos.lessonPlans,
    folders: repos.planFolders,
    templates: repos.planTemplates,
  }));
});

withParents(parentsFor.none, () => {
  fileStoreContract('PostgresFileStore', () => new PostgresFileStore(db));
});

withParents(parentsFor.class, () => {
  const games = {
    make: () => repos.games,
    sample: (schoolId: SchoolId, id: string) =>
      aGame({ schoolId, id: id as GameId, classId: 'class-1' as ClassId }),
  };
  scopedRepositoryContract('PostgresGameRepository', {
    ...games,
    change: (game) => ({ ...game, title: 'Changed' }),
    lists: [
      {
        name: 'listByTeacher',
        call: (repo, schoolId, g) => repo.listByTeacher(schoolId, g.teacherId),
      },
      {
        name: 'listByClass',
        call: (repo, schoolId, g) => repo.listByClass(schoolId, g.classId ?? ('none' as ClassId)),
      },
    ],
  });
  deletableContract('PostgresGameRepository', games);
  batchFindableContract('PostgresGameRepository', games);
});

withParents(parentsFor.games, () => {
  gamePlayRepositoryContract('Postgres', () => repos.gamePlays);
  gameHomeworkRepositoryContract('Postgres', () => repos.gameHomework);
  gameVersionRepositoryContract('Postgres', () => repos.gameVersions);
  liveRepositoryContract('Postgres', () => ({
    sessions: repos.liveSessions,
    players: repos.livePlayers,
    answers: repos.liveAnswers,
  }));
});

withParents(parentsFor.grading, () => {
  supportPlanRepositoryContract('Postgres', () => repos.supportPlans);
  assignmentVersionRepositoryContract('Postgres', () => repos.assignmentVersions);
  studentProfileRepositoryContract('Postgres', () => repos.studentProfiles);
  familyCardRepositoryContract('Postgres', () => repos.familyCards);
  studyHelperContract('Postgres', () => ({
    settings: repos.studyHelperSettings,
    turns: repos.studyHelperTurns,
  }));
  projectRepositoryContract('Postgres', () => repos.projects);
});

withParents(parentsFor.attendance, () => {
  courseRepositoryContract('Postgres', () => ({
    courses: repos.courses,
    attempts: repos.courseAttempts,
  }));
  courseAiLedgerContract('Postgres', () => repos.courseAi);

  it('turns the practice pictures of the first day into ones still to be made', async () => {
    const teacher = 'teacher-1' as UserId;
    const files = new PostgresFileStore(db);
    const image = (id: string, madeBy: 'ai' | 'teacher', alt: string) => ({
      id,
      kind: 'picture' as const,
      picture: {
        id,
        figure: { kind: 'image' as const, fileId: id, madeBy },
        alt,
        caption: null,
        credit: null,
      },
    });
    const types = { practice: 'image/png', real: 'image/jpeg', own: 'image/png' };
    for (const [id, contentType] of Object.entries(types)) {
      await files.put(coursePictureKey(schoolA, teacher, id), {
        bytes: new Uint8Array([1]),
        contentType,
      });
    }
    const parts = [
      image('practice', 'ai', 'A girl by a pond'),
      image('real', 'ai', 'A dog'),
      image('own', 'teacher', 'Our garden'),
    ];
    const course = aCourse({ schoolId: schoolA, teacherId: teacher });
    const [unit] = course.units;
    if (unit === undefined) throw new Error('no unit');
    await repos.courses.save({
      ...course,
      units: [{ ...unit, lessons: [aCourseLesson({ parts })] }],
    });
    await repos.courseAi.reserve({
      id: 'use-1',
      schoolId: schoolA,
      teacherId: teacher,
      kind: 'picture',
      at: new Date(),
      since: new Date(0),
      max: 30,
    });

    await repairPracticePictures(db as unknown as Kysely<unknown>);

    const repaired = await repos.courses.findById(schoolA, course.id);
    expect(repaired?.units[0]?.lessons[0]?.parts).toEqual([
      {
        ...parts[0],
        picture: { ...parts[0]?.picture, figure: { kind: 'wanted', scene: 'A girl by a pond' } },
      },
      parts[1],
      parts[2],
    ]);
    const has = async (id: string) => (await files.get(coursePictureKey(schoolA, teacher, id))).ok;
    expect([await has('practice'), await has('real'), await has('own')]).toEqual([
      false,
      true,
      true,
    ]);
    expect(await repos.courseAi.countSince(teacher, 'picture', new Date(0))).toBe(0);
  });

  it('says what TeacherHubPro is now in the posts already published, and changes nothing else', async () => {
    const at = new Date('2026-12-01T12:00:00Z');
    await db
      .insertInto('blog_posts')
      .values({
        id: 'post-1',
        category: 'blog',
        cover_key: null,
        author: 'TeacherHubPro',
        created_at: at,
        scheduled_for: null,
      })
      .execute();
    const version = (locale: string, body: string) => ({
      post_id: 'post-1',
      locale,
      slug: `post-${locale}`,
      title: 'One workspace',
      description: 'Plan in one workspace.',
      body,
      cover_alt: '',
      status: 'published' as const,
      published_at: at,
      updated_at: at,
    });
    await db
      .insertInto('blog_translations')
      .values([
        version(
          'en',
          'One workspace helps. [TeacherHubPro](/en) is an AI workspace for teachers, schools and homeschool families. It is an AI workspace for teachers that includes a planner, one of the tools in an AI workspace built for teachers, schools and homeschool families.',
        ),
        version(
          'es',
          'Un espacio de trabajo ayuda. [TeacherHubPro](/es) es un espacio de trabajo con IA para docentes, escuelas y familias. Es un espacio de trabajo con IA para docentes que incluye un planificador, una de las herramientas de un espacio de trabajo con IA pensado para docentes, escuelas y familias.',
        ),
      ])
      .execute();

    await correctBlogPositioning(db as unknown as Kysely<unknown>);

    const rows = await db.selectFrom('blog_translations').selectAll().orderBy('locale').execute();
    expect(rows).toEqual([
      version(
        'en',
        'One workspace helps. [TeacherHubPro](/en) is the intelligent education operating system for teachers, schools and homeschool families. It is an intelligent education operating system for teachers that includes a planner, one of the tools in the intelligent education operating system for teachers, schools and homeschool families.',
      ),
      version(
        'es',
        'Un espacio de trabajo ayuda. [TeacherHubPro](/es) es el sistema operativo educativo inteligente para docentes, escuelas y familias. Es un sistema operativo educativo inteligente para docentes que incluye un planificador, una de las herramientas del sistema operativo educativo inteligente pensado para docentes, escuelas y familias.',
      ),
    ]);
    await db.deleteFrom('blog_posts').where('id', '=', 'post-1').execute();
  });

  it('moves the homeschool posts already published to their own topic, and no others', async () => {
    const at = new Date('2026-12-01T12:00:00Z');
    const posts = [
      { id: 'home', category: 'families', slug: 'homeschool-daily-learning-log-printable' },
      { id: 'home-2', category: 'lesson-planning', slug: 'how-to-homeschool-with-a-planner' },
      { id: 'parents', category: 'families', slug: 'how-to-keep-parents-informed' },
    ];
    for (const { id, category, slug } of posts) {
      await db
        .insertInto('blog_posts')
        .values({
          id,
          category,
          cover_key: null,
          author: 'TeacherHubPro',
          created_at: at,
          scheduled_for: null,
        })
        .execute();
      await db
        .insertInto('blog_translations')
        .values({
          post_id: id,
          locale: 'en',
          slug,
          title: slug,
          description: '',
          body: '',
          cover_alt: '',
          status: 'published',
          published_at: at,
          updated_at: at,
        })
        .execute();
    }

    await moveHomeschoolPosts(db as unknown as Kysely<unknown>);

    const rows = await db
      .selectFrom('blog_posts')
      .select(['id', 'category'])
      .orderBy('id')
      .execute();
    expect(rows).toEqual([
      { id: 'home', category: 'homeschooling' },
      { id: 'home-2', category: 'homeschooling' },
      { id: 'parents', category: 'families' },
    ]);
    await db.deleteFrom('blog_posts').execute();
  });

  it('takes a teacher’s courses and their pictures to a new school, and deletes them with the teacher', async () => {
    const teacher = 'teacher-1' as UserId;
    const course = aCourse({ schoolId: schoolA, teacherId: teacher });
    const files = new PostgresFileStore(db);
    const file = { bytes: new Uint8Array([1, 2, 3]), contentType: 'image/png' };
    await repos.courses.save(course);
    await repos.courseAttempts.save(aCourseAttempt({ schoolId: schoolA }));
    await files.put(coursePictureKey(schoolA, teacher, 'file-1'), file);
    // The class is archived away first: a teacher with classes cannot move.
    await db.deleteFrom('students').execute();
    await db.deleteFrom('classes').execute();

    await repos.userDirectory.moveToSchool(teacher, schoolB);
    expect(await repos.courses.findById(schoolA, course.id)).toBeNull();
    expect(await repos.courses.findById(schoolB, course.id)).toEqual({
      ...course,
      schoolId: schoolB,
      classIds: [],
    });
    expect((await files.get(coursePictureKey(schoolA, teacher, 'file-1'))).ok).toBe(false);
    expect((await files.get(coursePictureKey(schoolB, teacher, 'file-1'))).ok).toBe(true);

    expect(await repos.userDirectory.delete(teacher)).toBe('deleted');
    expect(await repos.courses.findById(schoolB, course.id)).toBeNull();
    expect((await files.get(coursePictureKey(schoolB, teacher, 'file-1'))).ok).toBe(false);
  });
});

withParents(parentsFor.growth, () => {
  growthRepositoryContract('Postgres', () => ({
    goals: repos.growthGoals,
    reflections: repos.reflections,
    reviews: repos.materialReviews,
    usage: repos.growthCoachUsage,
  }));
});

withParents(parentsFor.rosterTeam, () => {
  recordViewLogContract('Postgres', () => repos.recordViews);
});

withParents(parentsFor.school, () => {
  pilotRepositoryContract('Postgres', () => repos.pilots);
  impactReportRepositoryContract('Postgres', () => repos.impactReports);
});

withParents(parentsFor.sharing, () => {
  sharedResourceRepositoryContract('Postgres', () => repos.sharedResources);
  resourceReportRepositoryContract('Postgres', () => ({
    shares: repos.sharedResources,
    reports: repos.resourceReports,
  }));

  it("removes a teacher's shares and reports when they move school or are deleted", async () => {
    const teacher1 = 'teacher-1' as UserId;
    const teacher2 = 'teacher-2' as UserId;
    const own = (id: string, teacherId: UserId) =>
      aSharedResource({
        id: id as SharedResourceId,
        sourceId: id,
        schoolId: schoolA,
        teacherId,
      });
    await repos.sharedResources.save(own('by-1', teacher1));
    await repos.sharedResources.save(own('by-2', teacher2));
    await repos.resourceReports.save(
      aResourceReport({ resourceId: 'by-2' as SharedResourceId, schoolId: schoolA }),
    );
    await repos.resourceReports.save(
      aResourceReport({
        id: 'report-2' as ResourceReportId,
        resourceId: 'by-1' as SharedResourceId,
        schoolId: schoolA,
        reporterId: teacher2,
      }),
    );

    await repos.userDirectory.moveToSchool(teacher2, schoolB);
    expect(await repos.sharedResources.findAny('by-2' as SharedResourceId)).toBeNull();
    expect(await repos.resourceReports.listAll(10)).toEqual([]);

    await repos.resourceReports.save(
      aResourceReport({ resourceId: 'by-1' as SharedResourceId, schoolId: schoolA }),
    );
    expect(await repos.userDirectory.delete(teacher1)).toBe('deleted');
    expect(await repos.sharedResources.findAny('by-1' as SharedResourceId)).toBeNull();
  });
});

withParents(parentsFor.lessons, () => {
  lessonRepositoryContract('Postgres', () => ({
    sessions: repos.lessonSessions,
    participants: repos.lessonParticipants,
    responses: repos.lessonResponses,
  }));
});

withParents(parentsFor.roster, () => {
  learningRepositoryContract('Postgres', () => ({
    paths: repos.learningPaths,
    attempts: repos.lessonAttempts,
  }));
});

withParents(parentsFor.roster, () => {
  portalRepositoryContract('Postgres', () => ({
    portalLinks: repos.portalLinks,
    trialReminders: repos.trialReminders,
    subscriptions: repos.subscriptions,
  }));
});

withParents(parentsFor.none, () => {
  const local = () => new LocalMailer(db);
  mailerContract('LocalMailer', {
    accepting: local,
    // The stand-in refuses addresses on the reserved .invalid domain.
    rejecting: () => ({
      send: (message) => local().send({ ...message, to: 'nobody@school.invalid' as Email }),
    }),
  });

  describe('LocalMailer (development mailbox)', () => {
    it('keeps what it sent, newest first, for the development mail page', async () => {
      let tick = Date.parse('2026-11-04T10:00:00Z');
      const mailer = new LocalMailer(db, { now: () => new Date((tick += 1000)) });
      const message = { to: 'parent@example.com' as Email, html: '<p>Hi</p>', text: 'Hi' };
      await mailer.send({ ...message, subject: 'First' });
      await mailer.send({ ...message, subject: 'Second' });
      const sent = await mailer.list(10);
      expect(sent.map((m) => m.subject)).toEqual(['Second', 'First']);
      expect(sent[0]).toMatchObject({ to: 'parent@example.com', text: 'Hi' });
      expect(await mailer.list(1)).toHaveLength(1);
    });
  });
});

withParents(parentsFor.rosterTeam, () => {
  observationRepositoryContract('Postgres', () => repos.observations);
  student360RepositoryContract('Postgres', () => ({
    notes: repos.studentNotes,
    insights: repos.studentInsights,
  }));
});

withParents(parentsFor.prep, () => {
  prepBatchRepositoryContract('Postgres', () => repos.prepBatches);
});

withParents(parentsFor.none, () => {
  adminContract('Postgres', () => repos);
});

withParents(parentsFor.none, () => {
  marketingContract('Postgres', () => repos);
});

withParents(parentsFor.none, () => {
  accountProtectionContract('Postgres', () => ({
    ...repos,
    jobs: new PostgresJobQueue(db, new SequentialIdGenerator('prot-job')),
  }));
});

withParents(parentsFor.none, () => {
  rateLimiterContract('PostgresRateLimiter', () => repos.rateLimiter);
  usedTicketRepositoryContract('PostgresUsedTicketRepository', () => repos.usedTickets);
});

withParents(parentsFor.school, () => {
  auditLogContract('PostgresAuditLog', () => repos.auditLog);
  approvalLogReaderContract('PostgresAuditLog', () => repos.auditLog);
});
