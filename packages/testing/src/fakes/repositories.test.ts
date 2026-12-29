import type {
  AssignmentId,
  AttendanceSessionId,
  ClassId,
  GameId,
  GradeCategoryId,
  GradeId,
  SchoolId,
  SemesterId,
  StudentId,
  SubmissionId,
  SubscriptionId,
  UserId,
} from '@thp/domain';
import {
  classRepositoryContract,
  semesterRepositoryContract,
  studentRepositoryContract,
} from '../contracts/roster.contract.ts';
import {
  batchFindableContract,
  deletableContract,
  scopedRepositoryContract,
} from '../contracts/scoped-repository.contract.ts';
import {
  attendanceLookupContract,
  gradeRepositoryContract,
  schoolRepositoryContract,
  subscriptionLookupContract,
  userLookupContract,
} from '../contracts/repository-lookups.contract.ts';
import {
  assignmentLookupContract,
  gradebookGradeContract,
  reportCardCommentContract,
} from '../contracts/gradebook.contract.ts';
import { plannerRepositoryContract } from '../contracts/planner.contract.ts';
import { assistantRepositoryContract } from '../contracts/assistant.contract.ts';
import { assignmentRepositoryContract } from '../contracts/assignments.contract.ts';
import { observationRepositoryContract } from '../contracts/observations.contract.ts';
import { student360RepositoryContract } from '../contracts/student360.contract.ts';
import { prepBatchRepositoryContract } from '../contracts/prep.contract.ts';
import { adminContract } from '../contracts/admin.contract.ts';
import { marketingContract } from '../contracts/marketing.contract.ts';
import {
  InMemoryChat,
  InMemoryEmailOptOuts,
  InMemoryFollowUpLog,
  InMemoryFollowUpSwitch,
  InMemoryLeadRepository,
} from './marketing.ts';
import {
  InMemoryPasswordTokenRepository,
  InMemoryPlatformStats,
  InMemorySchoolDirectory,
  InMemoryUserDirectory,
} from './admin.ts';
import {
  gameHomeworkRepositoryContract,
  gamePlayRepositoryContract,
} from '../contracts/games.contract.ts';
import { liveRepositoryContract } from '../contracts/live.contract.ts';
import { supportPlanRepositoryContract } from '../contracts/support-plans.contract.ts';
import { assignmentVersionRepositoryContract } from '../contracts/assignment-versions.contract.ts';
import { gameVersionRepositoryContract } from '../contracts/game-versions.contract.ts';
import { studentProfileRepositoryContract } from '../contracts/student-profiles.contract.ts';
import { familyCardRepositoryContract } from '../contracts/family-cards.contract.ts';
import { studyHelperContract } from '../contracts/study-helper.contract.ts';
import { projectRepositoryContract } from '../contracts/projects.contract.ts';
import { InMemoryProjectRepository } from './projects.ts';
import {
  courseAiLedgerContract,
  courseRepositoryContract,
  pictureMakerContract,
} from '../contracts/courses.contract.ts';
import {
  FakePictureMaker,
  InMemoryCourseAiLedger,
  InMemoryCourseAttemptRepository,
  InMemoryCourseRepository,
} from './courses.ts';
import { growthRepositoryContract } from '../contracts/growth.contract.ts';
import { recordViewLogContract } from '../contracts/privacy.contract.ts';
import { InMemoryRecordViewLog } from './privacy.ts';
import { pilotRepositoryContract } from '../contracts/pilots.contract.ts';
import { InMemoryPilotRepository } from './pilots.ts';
import { impactReportRepositoryContract } from '../contracts/impact.contract.ts';
import { InMemoryImpactReportRepository } from './impact.ts';
import {
  resourceReportRepositoryContract,
  sharedResourceRepositoryContract,
} from '../contracts/sharing.contract.ts';
import { InMemoryResourceReportRepository, InMemorySharedResourceRepository } from './sharing.ts';
import {
  InMemoryGrowthCoachUsage,
  InMemoryGrowthGoalRepository,
  InMemoryMaterialReviewRepository,
  InMemoryReflectionRepository,
} from './growth.ts';
import { InMemoryStudyHelperSettings, InMemoryStudyHelperTurns } from './study-helper.ts';
import { learningRepositoryContract } from '../contracts/learning.contract.ts';
import { portalRepositoryContract } from '../contracts/portals.contract.ts';
import {
  aClass,
  aGame,
  aGrade,
  aGradeCategory,
  anAssignment,
  anAttendanceSession,
  aSemester,
  aStudent,
  aSubmission,
  aSubscription,
  aUser,
} from '../fixtures.ts';
import {
  InMemoryAssignmentRepository,
  InMemoryAttendanceSessionRepository,
  InMemoryClassRepository,
  InMemoryGameRepository,
  InMemoryGameHomeworkRepository,
  InMemorySupportPlanRepository,
  InMemoryAssignmentVersionRepository,
  InMemoryGameVersionRepository,
  InMemoryObservationRepository,
  InMemoryStudentProfileRepository,
  InMemoryFamilyCardRepository,
  InMemoryGamePlayRepository,
  InMemoryLiveAnswerRepository,
  InMemoryLearningPathRepository,
  InMemoryPortalLinkRepository,
  InMemoryTrialReminderRepository,
  InMemoryLessonAttemptRepository,
  InMemoryLivePlayerRepository,
  InMemoryLiveSessionRepository,
  InMemoryGradeCategoryRepository,
  InMemoryGradeRepository,
  InMemoryLessonPlanRepository,
  InMemoryPlanFolderRepository,
  InMemoryPlanTemplateRepository,
  InMemoryAiGenerationRepository,
  InMemoryPresentationRepository,
  InMemoryRubricRepository,
  InMemorySubPacketRepository,
  InMemoryAttachmentRepository,
  InMemoryStudentLinkRepository,
  InMemoryClassroomConnectionRepository,
  InMemoryFormsExportRepository,
  InMemoryStudentInsightRepository,
  InMemoryPrepBatchRepository,
  InMemoryStudentNoteRepository,
  InMemoryReportCardCommentRepository,
  InMemorySchoolRepository,
  InMemorySemesterRepository,
  InMemoryStudentRepository,
  InMemorySubmissionRepository,
  InMemorySubscriptionRepository,
  InMemoryUserRepository,
} from './repositories.ts';

schoolRepositoryContract('InMemorySchoolRepository', () => new InMemorySchoolRepository());

scopedRepositoryContract('InMemoryUserRepository', {
  make: () => new InMemoryUserRepository(),
  sample: (schoolId, id) => aUser({ schoolId, id: id as UserId, email: `${id}@mail.com` }),
  change: (user) => ({ ...user, name: 'Changed' }),
  lists: [{ name: 'listBySchool', call: (repo, schoolId) => repo.listBySchool(schoolId) }],
});
userLookupContract('InMemoryUserRepository', () => new InMemoryUserRepository());

const classes = {
  make: () => new InMemoryClassRepository(),
  sample: (schoolId: SchoolId, id: string) => aClass({ schoolId, id: id as ClassId }),
};
scopedRepositoryContract('InMemoryClassRepository', {
  ...classes,
  change: (cls) => ({ ...cls, name: 'Changed' }),
  lists: [
    {
      name: 'listByTeacher',
      call: (repo, schoolId, cls) => repo.listByTeacher(schoolId, cls.teacherId),
    },
  ],
});
deletableContract('InMemoryClassRepository', classes);

const students = {
  make: () => new InMemoryStudentRepository(),
  sample: (schoolId: SchoolId, id: string) => aStudent({ schoolId, id: id as StudentId }),
};
scopedRepositoryContract('InMemoryStudentRepository', {
  ...students,
  change: (student) => ({ ...student, firstName: 'Changed' }),
  lists: [
    {
      name: 'listByClass',
      call: (repo, schoolId, student) => repo.listByClass(schoolId, student.classId),
    },
  ],
});
deletableContract('InMemoryStudentRepository', students);

const semesters = {
  make: () => new InMemorySemesterRepository(),
  sample: (schoolId: SchoolId, id: string) => aSemester({ schoolId, id: id as SemesterId }),
};
deletableContract('InMemorySemesterRepository', semesters);
scopedRepositoryContract('InMemorySemesterRepository', {
  ...semesters,
  change: (semester) => ({ ...semester, isActive: true }),
  lists: [{ name: 'listBySchool', call: (repo, schoolId) => repo.listBySchool(schoolId) }],
});

plannerRepositoryContract('InMemory', () => ({
  plans: new InMemoryLessonPlanRepository(),
  folders: new InMemoryPlanFolderRepository(),
  templates: new InMemoryPlanTemplateRepository(),
}));

assistantRepositoryContract('InMemory', () => ({
  rubrics: new InMemoryRubricRepository(),
  generations: new InMemoryAiGenerationRepository(),
  presentations: new InMemoryPresentationRepository(),
  subPackets: new InMemorySubPacketRepository(),
}));

const categories = {
  make: () => new InMemoryGradeCategoryRepository(),
  sample: (schoolId: SchoolId, id: string) =>
    aGradeCategory({ schoolId, id: id as GradeCategoryId }),
};
scopedRepositoryContract('InMemoryGradeCategoryRepository', {
  ...categories,
  change: (category) => ({ ...category, weightPercent: 40 }),
  lists: [
    { name: 'listByClass', call: (repo, schoolId, c) => repo.listByClass(schoolId, c.classId) },
  ],
});
deletableContract('InMemoryGradeCategoryRepository', categories);

const assignments = {
  make: () => new InMemoryAssignmentRepository(),
  sample: (schoolId: SchoolId, id: string) => anAssignment({ schoolId, id: id as AssignmentId }),
};
scopedRepositoryContract('InMemoryAssignmentRepository', {
  ...assignments,
  change: (assignment) => ({ ...assignment, title: 'Changed' }),
  lists: [
    { name: 'listByClass', call: (repo, schoolId, a) => repo.listByClass(schoolId, a.classId) },
  ],
});
deletableContract('InMemoryAssignmentRepository', assignments);
batchFindableContract('InMemoryAssignmentRepository', assignments);
assignmentLookupContract('InMemoryAssignmentRepository', () => new InMemoryAssignmentRepository());

scopedRepositoryContract('InMemoryGradeRepository', {
  make: () => new InMemoryGradeRepository(),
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
gradeRepositoryContract('InMemoryGradeRepository', () => new InMemoryGradeRepository());
gradebookGradeContract('InMemoryGradeRepository', () => new InMemoryGradeRepository());
reportCardCommentContract(
  'InMemoryReportCardCommentRepository',
  () => new InMemoryReportCardCommentRepository(),
);

const submissions = {
  make: () => new InMemorySubmissionRepository(),
  sample: (schoolId: SchoolId, id: string) => aSubmission({ schoolId, id: id as SubmissionId }),
};
scopedRepositoryContract('InMemorySubmissionRepository', {
  ...submissions,
  change: (submission) => ({ ...submission, aiFailure: 'timeout' }),
  lists: [
    {
      name: 'listByAssignment',
      call: (repo, schoolId, s) => repo.listByAssignment(schoolId, s.assignmentId),
    },
  ],
});

batchFindableContract('InMemorySubmissionRepository', submissions);

scopedRepositoryContract('InMemoryAttendanceSessionRepository', {
  make: () => new InMemoryAttendanceSessionRepository(),
  sample: (schoolId, id) => anAttendanceSession({ schoolId, id: id as AttendanceSessionId }),
  change: (session) => ({ ...session, status: 'submitted' as const }),
  lists: [
    { name: 'listByClass', call: (repo, schoolId, s) => repo.listByClass(schoolId, s.classId) },
  ],
});
attendanceLookupContract(
  'InMemoryAttendanceSessionRepository',
  () => new InMemoryAttendanceSessionRepository(),
);

const games = {
  make: () => new InMemoryGameRepository(),
  sample: (schoolId: SchoolId, id: string) =>
    aGame({ schoolId, id: id as GameId, classId: 'class-1' as ClassId }),
};
scopedRepositoryContract('InMemoryGameRepository', {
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
deletableContract('InMemoryGameRepository', games);
batchFindableContract('InMemoryGameRepository', games);
gamePlayRepositoryContract('InMemory', () => new InMemoryGamePlayRepository());
gameHomeworkRepositoryContract('InMemory', () => new InMemoryGameHomeworkRepository());
supportPlanRepositoryContract('InMemory', () => new InMemorySupportPlanRepository());
assignmentVersionRepositoryContract('InMemory', () => new InMemoryAssignmentVersionRepository());
gameVersionRepositoryContract('InMemory', () => new InMemoryGameVersionRepository());
studentProfileRepositoryContract('InMemory', () => new InMemoryStudentProfileRepository());
familyCardRepositoryContract('InMemory', () => new InMemoryFamilyCardRepository());
studyHelperContract('InMemory', () => ({
  settings: new InMemoryStudyHelperSettings(),
  turns: new InMemoryStudyHelperTurns(),
}));

scopedRepositoryContract('InMemorySubscriptionRepository', {
  make: () => new InMemorySubscriptionRepository(),
  sample: (schoolId, id) => aSubscription({ schoolId, id: id as SubscriptionId }),
  change: (subscription) => ({ ...subscription, status: 'canceled' as const }),
  lists: [{ name: 'listBySchool', call: (repo, schoolId) => repo.listBySchool(schoolId) }],
});
subscriptionLookupContract(
  'InMemorySubscriptionRepository',
  () => new InMemorySubscriptionRepository(),
);

classRepositoryContract('InMemoryClassRepository', () => new InMemoryClassRepository());
studentRepositoryContract('InMemoryStudentRepository', () => new InMemoryStudentRepository());
semesterRepositoryContract('InMemorySemesterRepository', () => new InMemorySemesterRepository());

assignmentRepositoryContract('InMemory', () => ({
  submissions: new InMemorySubmissionRepository(),
  attachments: new InMemoryAttachmentRepository(),
  studentLinks: new InMemoryStudentLinkRepository(),
  classroomConnections: new InMemoryClassroomConnectionRepository(),
  formsExports: new InMemoryFormsExportRepository(),
}));

liveRepositoryContract('InMemory', () => ({
  sessions: new InMemoryLiveSessionRepository(),
  players: new InMemoryLivePlayerRepository(),
  answers: new InMemoryLiveAnswerRepository(),
}));

learningRepositoryContract('InMemory', () => ({
  paths: new InMemoryLearningPathRepository(),
  attempts: new InMemoryLessonAttemptRepository(),
}));

portalRepositoryContract('InMemory', () => ({
  portalLinks: new InMemoryPortalLinkRepository(),
  trialReminders: new InMemoryTrialReminderRepository(),
  subscriptions: new InMemorySubscriptionRepository(),
}));

observationRepositoryContract('InMemory', () => new InMemoryObservationRepository());
student360RepositoryContract('InMemory', () => ({
  notes: new InMemoryStudentNoteRepository(),
  insights: new InMemoryStudentInsightRepository(),
}));

prepBatchRepositoryContract('InMemory', () => new InMemoryPrepBatchRepository());

adminContract('InMemory', () => {
  const stores = {
    schools: new InMemorySchoolRepository(),
    users: new InMemoryUserRepository(),
    classes: new InMemoryClassRepository(),
    students: new InMemoryStudentRepository(),
    lessonPlans: new InMemoryLessonPlanRepository(),
    presentations: new InMemoryPresentationRepository(),
    generations: new InMemoryAiGenerationRepository(),
    grades: new InMemoryGradeRepository(),
    subscriptions: new InMemorySubscriptionRepository(),
  };
  return {
    ...stores,
    schoolDirectory: new InMemorySchoolDirectory(stores),
    userDirectory: new InMemoryUserDirectory(stores),
    platformStats: new InMemoryPlatformStats(stores),
    passwordTokens: new InMemoryPasswordTokenRepository(),
  };
});

marketingContract('InMemory', () => {
  const chat = new InMemoryChat();
  const leads = new InMemoryLeadRepository();
  return {
    leads,
    chatSessions: chat,
    chatTurns: chat,
    followUps: new InMemoryFollowUpLog(leads),
    emailOptOuts: new InMemoryEmailOptOuts(),
    followUpSwitch: new InMemoryFollowUpSwitch(),
  };
});

projectRepositoryContract('InMemory', () => new InMemoryProjectRepository());
courseRepositoryContract('InMemory', () => ({
  courses: new InMemoryCourseRepository(),
  attempts: new InMemoryCourseAttemptRepository(),
}));
courseAiLedgerContract('InMemory', () => new InMemoryCourseAiLedger());
pictureMakerContract('FakePictureMaker', {
  working: () => new FakePictureMaker(),
  failing: (code) => new FakePictureMaker(code),
});
growthRepositoryContract('InMemory', () => {
  const goals = new InMemoryGrowthGoalRepository();
  const reflections = new InMemoryReflectionRepository();
  const reviews = new InMemoryMaterialReviewRepository();
  return {
    goals,
    reflections,
    reviews,
    usage: new InMemoryGrowthCoachUsage(goals, reflections, reviews),
  };
});

recordViewLogContract('InMemory', () => new InMemoryRecordViewLog());
pilotRepositoryContract('InMemory', () => new InMemoryPilotRepository());
sharedResourceRepositoryContract('InMemory', () => new InMemorySharedResourceRepository());
resourceReportRepositoryContract('InMemory', () => ({
  shares: new InMemorySharedResourceRepository(),
  reports: new InMemoryResourceReportRepository(),
}));
impactReportRepositoryContract('InMemory', () => new InMemoryImpactReportRepository());
