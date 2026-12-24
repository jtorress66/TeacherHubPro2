import {
  classSkills,
  contactsForFamily,
  familyLearning,
  familySupports,
  type StudentSupport,
  type Class,
  type FamilyLearning,
  type SchoolId,
  type StudentId,
  type FamilyContacts,
  buildFamilyReport,
  familyAnnouncements,
  familyAnnouncementDays,
  localDateIn,
  ok,
  type Announcement,
  type FamilyReport,
  type Result,
  type SchoolEvent,
  type ProgressReport,
} from '@thp/domain';
import type {
  StudentContactsRepository,
  AnnouncementRepository,
  ConsentAnswerRepository,
  ProgressReportRepository,
  ConsentRequestRepository,
  LunchMenuRepository,
  ReturnedFormRepository,
  SchoolDocumentRepository,
  AssignmentRepository,
  AttendanceSessionRepository,
  ClassRepository,
  Clock,
  GameHomeworkRepository,
  GamePlayRepository,
  GameRepository,
  GradeCategoryRepository,
  GradeRepository,
  LearningPathRepository,
  LessonAttemptRepository,
  PortalLinkRepository,
  SchoolRepository,
  SchoolEventRepository,
  SemesterRepository,
  StudentRepository,
  TokenHasher,
  FamilyCardRepository,
  SubmissionRepository,
  StudentProfileRepository,
  LiveSessionRepository,
  LivePlayerRepository,
  LiveAnswerRepository,
} from '@thp/ports';
import type { SchoolBookDeps } from '../standards/school-book.ts';
import { loadClassEvidence } from '../students/class-evidence.ts';
import { familyConsents, type FamilyConsent } from '../consents/consents.ts';
import { familyProgressReports } from '../progress/progress-reports.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { openFamilyLink, type FamilyLinkDeps } from './family-link.ts';
import { familyLunch, type FamilyLunch } from '../lunch/lunch-menu.ts';
import { familyDocuments, type FamilyDocument } from '../school-documents/school-documents.ts';
import { upcomingSchoolEvents } from '../school-news/school-news.ts';
import { studentHomework, type StudentHomework } from '../games/homework.ts';

export interface FamilyPortal {
  readonly firstName: string;
  readonly lastName: string;
  readonly className: string;
  readonly schoolName: string;
  /** Changes with each new logo (for the browser's cache); null when the school has none. */
  readonly logoKey: string | null;
  readonly report: FamilyReport;
  /** The school's and the class's recent posts, newest first. */
  readonly announcements: readonly Announcement[];
  /** School days and events coming up, earliest first. */
  readonly events: readonly SchoolEvent[];
  /** This week's and next week's lunches, and the school's menu PDF if any. */
  readonly lunch: FamilyLunch;
  /** The school's and the class's documents, newest first, with the family's newest return. */
  readonly documents: readonly FamilyDocument[];
  /** The child's guardians and emergency contacts, so the family can check them. */
  readonly contacts: FamilyContacts | null;
  /** The school's and the class's consent requests, newest first, with the family's answer. */
  readonly consents: readonly FamilyConsent[];
  /** Progress reports sent for the child, newest first, each with its signature once given. */
  readonly progressReports: readonly ProgressReport[];
  /** The child's homework games still open (or late), soonest due first; never a grade. */
  readonly homework: readonly StudentHomework[];
  /** TeacherHubPro 2.0: the skills the teacher shared with families, with the child's progress. */
  readonly learning: readonly FamilyLearning[];
  /** TeacherHubPro 2.0: what helps the child, only as far as their teacher chose to share it. */
  readonly supports: readonly StudentSupport[];
}

/**
 * What a family sees through their link: one student's confirmed grades, attendance, learning
 * and games. Read-only; an unknown, revoked or expired link is simply not found.
 */
/** The child's contacts as the family sees them (phones and emails partly hidden). */
async function familyContacts(
  repo: StudentContactsRepository,
  schoolId: SchoolId,
  studentId: StudentId,
): Promise<FamilyContacts | null> {
  const contacts = await repo.find(schoolId, studentId);
  return contacts === null ? null : contactsForFamily(contacts);
}

export class OpenFamilyPortal {
  constructor(
    private readonly deps: FamilyLinkDeps &
      SchoolBookDeps & {
        readonly portalLinks: PortalLinkRepository;
        readonly tokenHasher: TokenHasher;
        readonly clock: Clock;
        readonly schools: SchoolRepository;
        readonly classes: ClassRepository;
        readonly students: StudentRepository;
        readonly semesters: SemesterRepository;
        readonly gradeCategories: GradeCategoryRepository;
        readonly assignments: AssignmentRepository;
        readonly grades: GradeRepository;
        readonly attendanceSessions: AttendanceSessionRepository;
        readonly learningPaths: LearningPathRepository;
        readonly lessonAttempts: LessonAttemptRepository;
        readonly games: GameRepository;
        readonly gamePlays: GamePlayRepository;
        readonly gameHomework: GameHomeworkRepository;
        readonly announcements: AnnouncementRepository;
        readonly schoolEvents: SchoolEventRepository;
        readonly lunchMenus: LunchMenuRepository;
        readonly schoolDocuments: SchoolDocumentRepository;
        readonly returnedForms: ReturnedFormRepository;
        readonly studentContacts: StudentContactsRepository;
        readonly consentRequests: ConsentRequestRepository;
        readonly consentAnswers: ConsentAnswerRepository;
        readonly progressReports: ProgressReportRepository;
        readonly familyCards: FamilyCardRepository;
        readonly submissions: SubmissionRepository;
        readonly liveSessions: LiveSessionRepository;
        readonly livePlayers: LivePlayerRepository;
        readonly liveAnswers: LiveAnswerRepository;
        readonly studentProfiles: StudentProfileRepository;
      },
  ) {}

  async execute(input: {
    readonly token: string;
    /** The family's time zone, for "upcoming" work. */
    readonly timeZone: string;
  }): Promise<Result<FamilyPortal, UseCaseError>> {
    const { deps } = this;
    const now = deps.clock.now();
    const opened = await openFamilyLink(deps, input.token);
    if (!opened.ok) return opened;
    const link = opened.value;
    const { schoolId, studentId } = link;
    const student = await deps.students.findById(schoolId, studentId);
    const cls = await deps.classes.findById(schoolId, link.classId);
    if (student?.classId !== link.classId || cls === null) return fail('not_found');
    const school = await deps.schools.findById(schoolId);
    const semester =
      cls.semesterId === null ? null : await deps.semesters.findById(schoolId, cls.semesterId);
    const range = semester ? { from: semester.startDate, to: semester.endDate } : undefined;
    const paths = (await deps.learningPaths.listByStudent(schoolId, studentId)).filter(
      (path) => path.status !== 'draft',
    );
    const games = await deps.games.listByClass(schoolId, cls.id);
    const plays = (
      await Promise.all(games.map((game) => deps.gamePlays.listByGame(schoolId, game.id)))
    ).flat();
    const today = localDateIn(now, input.timeZone);
    const report = buildFamilyReport({
      studentId,
      today,
      categories: await deps.gradeCategories.listByClass(schoolId, cls.id),
      assignments: await deps.assignments.listByClass(schoolId, cls.id),
      grades: await deps.grades.listByStudent(schoolId, studentId),
      sessions: await deps.attendanceSessions.listByClass(schoolId, cls.id, range),
      paths,
      attempts: await deps.lessonAttempts.listByPaths(
        schoolId,
        paths.map((path) => path.id),
      ),
      plays: plays.filter((play) => play.studentId === studentId),
    });
    return ok({
      firstName: student.firstName,
      lastName: student.lastName,
      className: cls.name,
      schoolName: school?.name ?? '',
      logoKey: school?.logoKey ?? null,
      report,
      announcements: familyAnnouncements(
        await deps.announcements.listBySchool(
          schoolId,
          new Date(now.getTime() - familyAnnouncementDays * 86_400_000),
        ),
        cls.id,
        now,
      ),
      events: upcomingSchoolEvents(await deps.schoolEvents.listBySchool(schoolId), today),
      lunch: await familyLunch(deps.lunchMenus, schoolId, today),
      documents: await familyDocuments(deps, schoolId, { classId: cls.id, studentId }),
      contacts: await familyContacts(deps.studentContacts, schoolId, studentId),
      consents: await familyConsents(deps, schoolId, { classId: cls.id, studentId }),
      progressReports: await familyProgressReports(deps, schoolId, studentId),
      homework: await studentHomework(deps, { schoolId, classId: cls.id, studentId }, games, now),
      learning: school?.preview === true ? await this.learning(cls, studentId) : [],
      supports: school?.preview === true ? await this.supports(schoolId, studentId) : [],
    });
  }

  /** Only the supports the teacher shared leave this method: never the others, or the interests. */
  private async supports(
    schoolId: SchoolId,
    studentId: StudentId,
  ): Promise<readonly StudentSupport[]> {
    const profile = await this.deps.studentProfiles.findById(schoolId, studentId);
    return profile === null ? [] : familySupports(profile);
  }

  /** The shared family cards, with the child's progress from the class's confirmed results. */
  private async learning(cls: Class, studentId: StudentId): Promise<FamilyLearning[]> {
    const cards = await this.deps.familyCards.listByClass(cls.schoolId, cls.id);
    if (!cards.some((card) => card.sharedAt !== null)) return [];
    const evidence = await loadClassEvidence(this.deps, cls);
    return familyLearning(cards, classSkills(evidence), studentId);
  }
}
