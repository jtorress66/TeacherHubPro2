import {
  findLesson,
  lessonWords,
  byCurriculumOrder,
  canExportSchoolData,
  ok,
  type AssistantSubject,
  type StandardDomain,
  type Assignment,
  type AttendanceStatus,
  type AuditEventId,
  type Class,
  type GradeLevel,
  type GradeStatus,
  type HelperReplyKind,
  type ProjectStatus,
  type Language,
  type StudentSupport,
  type LocalDate,
  type SchoolEventKind,
  type ReturnStatus,
  type ConsentDecision,
  type ConsentKind,
  type MessageSide,
  type AdmissionGrade,
  type ApplicationStatus,
  type ContactRelationship,
  type Result,
  type Role,
  type Student,
  type User,
  type Course,
} from '@thp/domain';
import type {
  AssignmentRepository,
  AttendanceSessionRepository,
  AuditLog,
  ClassRepository,
  Clock,
  AnnouncementRepository,
  CurriculumGuideRepository,
  SchoolStandardsRepository,
  SchoolEventRepository,
  LunchMenuRepository,
  SchoolDocumentRepository,
  ReturnedFormRepository,
  ConsentAnswerRepository,
  ProgressReportRepository,
  ConsentRequestRepository,
  FamilyMessageRepository,
  ApplicationRepository,
  StudentContactsRepository,
  StudentProfileRepository,
  FamilyCardRepository,
  StudyHelperTurnRepository,
  ProjectRepository,
  CourseRepository,
  CourseAttemptRepository,
  FileStore,
  GradeCategoryRepository,
  GradeRepository,
  IdGenerator,
  StudentRepository,
  SubmissionRepository,
  SubscriptionRepository,
  UserRepository,
} from '@thp/ports';
import { findSchoolSubscription } from '../accounts/school-subscription.ts';
import { fail, type UseCaseError } from '../errors.ts';

/** Every table a school gets back, with names in place of IDs, ready to write as files. */
export interface SchoolExport {
  readonly teachers: readonly { name: string; email: string; role: Role }[];
  readonly classes: readonly {
    name: string;
    teacher: string;
    subject: string | null;
    grade: string | null;
    section: string | null;
    schoolYear: string | null;
    archived: boolean;
  }[];
  readonly students: readonly {
    className: string;
    student: string;
    firstName: string;
    lastName: string;
    studentNumber: string | null;
    parentEmail: string | null;
    accommodations: string | null;
    familyLanguage: Language | null;
    supports: readonly StudentSupport[];
    interests: readonly string[];
  }[];
  /** Each student's guardians, then emergency contacts. */
  readonly contacts: readonly {
    className: string;
    student: string;
    kind: 'guardian' | 'emergency';
    name: string;
    relationship: ContactRelationship;
    email: string | null;
    phones: string;
    canPickUp: boolean | null;
  }[];
  readonly assignments: readonly {
    className: string;
    title: string;
    category: string;
    points: number;
    dueDate: LocalDate | null;
  }[];
  readonly grades: readonly {
    className: string;
    student: string;
    assignment: string;
    status: GradeStatus;
    score: number | null;
    comment: string | null;
  }[];
  readonly attendance: readonly {
    className: string;
    student: string;
    date: LocalDate;
    status: AttendanceStatus;
    minutesLate: number | null;
    note: string | null;
  }[];
  readonly answers: readonly {
    className: string;
    student: string;
    assignment: string;
    /** The question's place in the assignment, from 1. */
    question: number;
    prompt: string;
    answer: string;
    submittedAt: Date;
    late: boolean;
  }[];
  /** The school's announcements, oldest first; audience null is the whole school. */
  readonly announcements: readonly {
    postedAt: Date;
    audience: string | null;
    author: string;
    title: string;
    body: string;
    emailed: boolean;
  }[];
  /** Every lesson of the teachers' courses, in order, with its text. */
  readonly courses: readonly {
    teacher: string;
    course: string;
    subject: AssistantSubject;
    grade: string;
    unit: string;
    lesson: string;
    standards: readonly string[];
    ready: boolean;
    text: string;
  }[];
  /** What students finished in courses, oldest first per student. */
  readonly courseProgress: readonly {
    className: string;
    student: string;
    course: string;
    lesson: string;
    score: number;
    total: number;
    finishedAt: Date;
  }[];
  /** TeacherHubPro 2.0: every real-world project, draft or assigned, newest first per class. */
  readonly projects: readonly {
    className: string;
    title: string;
    standards: readonly string[];
    status: ProjectStatus;
    scenario: string;
    createdAt: Date;
  }[];
  /** TeacherHubPro 2.0: every question asked of the study helper, oldest first per class. */
  readonly studyHelper: readonly {
    className: string;
    student: string;
    askedAt: Date;
    standard: string;
    /** As the AI saw it: personal details already removed. */
    message: string;
    /** Null while waiting, or when no reply came. */
    kind: HelperReplyKind | null;
    /** Null for a wellbeing concern, which shows the student a fixed message instead. */
    reply: string | null;
  }[];
  /** TeacherHubPro 2.0: each class's family cards, a standard explained for families. */
  readonly familyCards: readonly {
    className: string;
    standard: string;
    language: Language;
    title: string;
    meaning: string;
    steps: readonly string[];
    minutes: number;
    /** When families started seeing it; null while it is a draft or no longer shared. */
    sharedAt: Date | null;
    /** The languages of its checked translations. */
    translations: readonly Language[];
  }[];
  /** Applications from families, oldest first, one row per child applying. */
  readonly applications: readonly {
    submittedAt: Date;
    status: ApplicationStatus;
    guardian: string;
    email: string;
    phone: string | null;
    secondGuardian: string | null;
    address: string;
    student: string;
    birthdate: LocalDate;
    grade: AdmissionGrade;
    schoolYear: string;
    notes: string | null;
    staffNotes: string | null;
  }[];
  /** The messages between families and teachers, oldest first; author null is the family. */
  readonly messages: readonly {
    className: string;
    student: string;
    from: MessageSide;
    author: string | null;
    body: string;
    sentAt: Date;
  }[];
  /** The documents the school posted, oldest first; audience null is the whole school. */
  readonly documents: readonly {
    title: string;
    audience: string | null;
    postedBy: string;
    fileName: string;
    mustReturn: boolean;
    postedAt: Date;
  }[];
  /** The forms families sent back, oldest first. */
  readonly returns: readonly {
    document: string;
    className: string;
    student: string;
    fileName: string;
    status: ReturnStatus;
    note: string | null;
    uploadedAt: Date;
  }[];
  /** Every consent answer families gave, oldest first; audience null is the whole school. */
  readonly consents: readonly {
    request: string;
    kind: ConsentKind;
    audience: string | null;
    className: string;
    student: string;
    decision: ConsentDecision;
    signedName: string;
    answeredAt: Date;
  }[];
  /** Every progress report sent to families, oldest first, signed or still waiting. */
  readonly progress: readonly {
    title: string;
    className: string;
    student: string;
    sentAt: Date;
    signedName: string | null;
    signedAt: Date | null;
  }[];
  /**
   * The files themselves: each document in its own folder, each returned form under its class
   * and student. `parts` are folder and file names, safe to use as paths.
   */
  readonly files: readonly {
    kind: 'document' | 'return';
    parts: readonly string[];
    bytes: Uint8Array;
  }[];
  /** The school's lunch menu, day by day. */
  readonly lunch: readonly {
    date: LocalDate;
    menu: string;
    allergyNotes: string | null;
  }[];
  /** The school calendar's days with no school and events, earliest first. */
  readonly calendar: readonly {
    kind: SchoolEventKind;
    title: string;
    startDate: LocalDate;
    endDate: LocalDate;
    notes: string | null;
  }[];
  /** The school's own curriculum guides, as the AI reads them. */
  readonly curriculum: readonly {
    subject: AssistantSubject;
    grade: GradeLevel;
    title: string;
    sourceName: string | null;
    text: string;
  }[];
  /** The school's own list of standards. */
  readonly standards: readonly {
    list: string;
    code: string;
    description: string;
    subject: AssistantSubject;
    grades: readonly GradeLevel[];
    category: StandardDomain | null;
  }[];
}

type Tables = { -readonly [K in keyof SchoolExport]: SchoolExport[K][number][] };

export interface ExportSchoolDataDeps {
  readonly users: UserRepository;
  readonly subscriptions: SubscriptionRepository;
  readonly classes: ClassRepository;
  readonly students: StudentRepository;
  readonly gradeCategories: GradeCategoryRepository;
  readonly assignments: AssignmentRepository;
  readonly grades: GradeRepository;
  readonly attendanceSessions: AttendanceSessionRepository;
  readonly submissions: SubmissionRepository;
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
  readonly applications: ApplicationRepository;
  readonly studentContacts: StudentContactsRepository;
  readonly studentProfiles: StudentProfileRepository;
  readonly familyCards: FamilyCardRepository;
  readonly studyHelperTurns: StudyHelperTurnRepository;
  readonly projects: ProjectRepository;
  readonly courses: CourseRepository;
  readonly courseAttempts: CourseAttemptRepository;
  readonly files: FileStore;
  readonly auditLog: AuditLog;
  readonly ids: IdGenerator;
  readonly clock: Clock;
}

/** A name safe as a folder or file name in a ZIP: no slashes or characters Windows refuses. */
const safeName = (name: string): string => name.replace(/[\\/:*?"<>|]/gu, '-').trim() || '-';

const fullName = (student: Student) => `${student.firstName} ${student.lastName}`;
const byName = (a: Student, b: Student) =>
  a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName);

/**
 * All of a school's data for its admins or account owner to keep or take elsewhere: teachers,
 * classes (archived too), students, assignments, grades, attendance, handed-in answers, the
 * school's curriculum guides, its announcements, its calendar, its lunch menu, and its documents
 * and the forms families sent back (with their files). The
 * made-up sample class and teachers' private notes are left out. Each download is logged.
 */
export class ExportSchoolData {
  constructor(private readonly deps: ExportSchoolDataDeps) {}

  /** Whether to offer the download to this person. */
  async isOpenTo(actor: User): Promise<boolean> {
    const subscription = await findSchoolSubscription(this.deps.subscriptions, actor.schoolId);
    return canExportSchoolData(actor, subscription);
  }

  async execute(input: { readonly actor: User }): Promise<Result<SchoolExport, UseCaseError>> {
    const { actor } = input;
    if (!(await this.isOpenTo(actor))) return fail('forbidden');

    const users = [...(await this.deps.users.listBySchool(actor.schoolId))].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    const classes = (
      await this.deps.classes.listBySchool(actor.schoolId, { includeArchived: true })
    )
      .filter((cls) => !cls.sample)
      .sort((a, b) => a.name.localeCompare(b.name));
    const own = await this.deps.schoolStandards.find(actor.schoolId);
    const tables: Tables = {
      teachers: users.map((user) => ({ name: user.name, email: user.email, role: user.role })),
      classes: [],
      students: [],
      assignments: [],
      grades: [],
      attendance: [],
      answers: [],
      announcements: [],
      calendar: [],
      lunch: [],
      documents: [],
      returns: [],
      consents: [],
      progress: [],
      files: [],
      messages: [],
      applications: [],
      familyCards: [],
      studyHelper: [],
      projects: [],
      courses: [],
      courseProgress: [],
      contacts: [],
      standards: (own?.standards ?? []).map((standard) => ({
        list: own?.name ?? '',
        ...standard,
      })),
      curriculum: [...(await this.deps.curriculumGuides.listBySchool(actor.schoolId))]
        .sort(byCurriculumOrder)
        .map(({ subject, grade, title, sourceName, text }) => ({
          subject,
          grade,
          title,
          sourceName,
          text,
        })),
    };
    const teacherName = new Map(users.map((user) => [user.id, user.name]));
    const courses = await this.addCourses(tables, users);
    await this.addNews(tables, actor, teacherName);
    await this.addDocuments(tables, actor, teacherName);
    for (const application of [
      ...(await this.deps.applications.listBySchool(actor.schoolId)),
    ].reverse()) {
      const [first, second] = application.guardians;
      const name = (person: { firstName: string; lastName: string }) =>
        `${person.firstName} ${person.lastName}`;
      const home = application.address;
      for (const student of application.students) {
        tables.applications.push({
          submittedAt: application.submittedAt,
          status: application.status,
          guardian: first === undefined ? '' : name(first),
          email: first?.email ?? '',
          phone: first?.cellPhone ?? first?.workPhone ?? null,
          secondGuardian: second === undefined ? null : `${name(second)} (${second.email})`,
          address: `${home.street}, ${home.city}, ${home.region} ${home.postalCode}, ${home.country}`,
          student: name(student),
          birthdate: student.birthdate,
          grade: student.grade,
          schoolYear: student.schoolYear,
          notes: application.notes,
          staffNotes: application.staffNotes,
        });
      }
    }
    for (const cls of classes) {
      tables.classes.push({
        name: cls.name,
        teacher: teacherName.get(cls.teacherId) ?? '',
        subject: cls.subject,
        grade: cls.grade,
        section: cls.section,
        schoolYear: cls.schoolYear,
        archived: cls.archivedAt !== null,
      });
      await this.addClass(tables, cls);
      await this.addCourseProgress(tables, cls, courses);
    }
    await this.deps.auditLog.record({
      id: this.deps.ids.next() as AuditEventId,
      schoolId: actor.schoolId,
      actorId: actor.id,
      action: 'school_data_exported',
      targetId: null,
      at: this.deps.clock.now(),
      review: null,
      count: null,
      classId: null,
    });
    return ok(tables);
  }

  /** The announcements (oldest first) and the calendar, with names in place of IDs. */
  private async addNews(
    tables: Tables,
    actor: User,
    teacherName: ReadonlyMap<string, string>,
  ): Promise<void> {
    const { schoolId } = actor;
    const allClasses = await this.deps.classes.listBySchool(schoolId, { includeArchived: true });
    const className = new Map(allClasses.map((cls) => [cls.id, cls.name]));
    const posts = [...(await this.deps.announcements.listBySchool(schoolId))].reverse();
    tables.announcements = posts.map((post) => ({
      postedAt: post.postedAt,
      audience: post.classId === null ? null : (className.get(post.classId) ?? ''),
      author: teacherName.get(post.authorId) ?? '',
      title: post.title,
      body: post.body,
      emailed: post.emailFamilies,
    }));
    tables.calendar = (await this.deps.schoolEvents.listBySchool(schoolId)).map((event) => ({
      kind: event.kind,
      title: event.title,
      startDate: event.startDate,
      endDate: event.endDate,
      notes: event.notes,
    }));
    tables.lunch = (await this.deps.lunchMenus.listBySchool(schoolId)).map(
      ({ date, menu, allergyNotes }) => ({ date, menu, allergyNotes }),
    );
  }

  /**
   * The documents, returned forms (as tables and as files under readable folders), consent answers
   * and messages.
   */
  private async addDocuments(
    tables: Tables,
    actor: User,
    teacherName: ReadonlyMap<string, string>,
  ): Promise<void> {
    const { schoolId } = actor;
    const { deps } = this;
    const classes = await deps.classes.listBySchool(schoolId, { includeArchived: true });
    const className = new Map(classes.map((cls) => [cls.id as string, cls.name]));
    const documents = [...(await deps.schoolDocuments.listBySchool(schoolId))].reverse();
    const titles = new Map(documents.map((d) => [d.id as string, d.title]));
    const students = new Map<string, Student>();
    for (const cls of classes) {
      for (const student of await deps.students.listByClass(schoolId, cls.id)) {
        students.set(student.id, student);
      }
    }
    const short = (id: string) => id.slice(0, 8);
    for (const document of documents) {
      tables.documents.push({
        title: document.title,
        audience: document.classId === null ? null : (className.get(document.classId) ?? ''),
        postedBy: teacherName.get(document.authorId) ?? '',
        fileName: document.fileName,
        mustReturn: document.mustReturn,
        postedAt: document.postedAt,
      });
      const file = await deps.files.get(document.key);
      if (file.ok) {
        tables.files.push({
          kind: 'document',
          parts: [
            safeName(`${document.title} (${short(document.id)})`),
            safeName(document.fileName),
          ],
          bytes: file.value.bytes,
        });
      }
    }
    const requests = new Map(
      (await deps.consentRequests.listBySchool(schoolId)).map((r) => [r.id as string, r]),
    );
    for (const answer of await deps.consentAnswers.listBySchool(schoolId)) {
      const request = requests.get(answer.requestId);
      const student = students.get(answer.studentId);
      if (request === undefined) continue;
      tables.consents.push({
        request: request.title,
        kind: request.kind,
        audience: request.classId === null ? null : (className.get(request.classId) ?? ''),
        className: student === undefined ? '' : (className.get(student.classId) ?? ''),
        student: student === undefined ? '' : fullName(student),
        decision: answer.decision,
        signedName: answer.signedName,
        answeredAt: answer.answeredAt,
      });
    }
    for (const report of await deps.progressReports.listBySchool(schoolId)) {
      const student = students.get(report.studentId);
      tables.progress.push({
        title: report.title,
        className: report.snapshot.className,
        student: student === undefined ? '' : fullName(student),
        sentAt: report.sentAt,
        signedName: report.signedName,
        signedAt: report.signedAt,
      });
    }
    for (const message of await deps.familyMessages.listBySchool(schoolId)) {
      const student = students.get(message.studentId);
      tables.messages.push({
        className: className.get(message.classId) ?? '',
        student: student === undefined ? '' : fullName(student),
        from: message.from,
        author: message.authorId === null ? null : (teacherName.get(message.authorId) ?? ''),
        body: message.body,
        sentAt: message.sentAt,
      });
    }
    for (const form of await deps.returnedForms.listBySchool(schoolId)) {
      const student = students.get(form.studentId);
      const classOf = student === undefined ? '' : (className.get(student.classId) ?? '');
      const name = student === undefined ? '' : fullName(student);
      const title = titles.get(form.documentId) ?? '';
      tables.returns.push({
        document: title,
        className: classOf,
        student: name,
        fileName: form.fileName,
        status: form.status,
        note: form.note,
        uploadedAt: form.uploadedAt,
      });
      const file = await deps.files.get(form.key);
      if (file.ok) {
        tables.files.push({
          kind: 'return',
          parts: [
            safeName(classOf),
            safeName(name),
            safeName(`${title} (${short(form.id)}) ${form.fileName}`),
          ],
          bytes: file.value.bytes,
        });
      }
    }
  }

  /** The teachers' courses, a row for each lesson; returned to name what students finished. */
  private async addCourses(tables: Tables, users: readonly User[]): Promise<readonly Course[]> {
    const courses: Course[] = [];
    for (const user of users) {
      for (const { id } of await this.deps.courses.listByTeacher(user.schoolId, user.id)) {
        const course = await this.deps.courses.findById(user.schoolId, id);
        if (course === null) continue;
        courses.push(course);
        for (const unit of course.units) {
          for (const lesson of unit.lessons) {
            tables.courses.push({
              teacher: user.name,
              course: course.title,
              subject: course.subject,
              grade: course.grade,
              unit: unit.title,
              lesson: lesson.title,
              standards: lesson.standards,
              ready: lesson.ready,
              text: lessonWords(lesson),
            });
          }
        }
      }
    }
    return courses;
  }

  private async addCourseProgress(
    tables: Tables,
    cls: Class,
    courses: readonly Course[],
  ): Promise<void> {
    if (courses.length === 0) return;
    for (const student of await this.deps.students.listByClass(cls.schoolId, cls.id)) {
      const attempts = await this.deps.courseAttempts.listByStudent(cls.schoolId, student.id);
      for (const attempt of attempts) {
        const course = courses.find(({ id }) => id === attempt.courseId);
        const lesson = course === undefined ? null : findLesson(course, attempt.lessonId);
        if (course === undefined || lesson === null) continue;
        tables.courseProgress.push({
          className: cls.name,
          student: `${student.firstName} ${student.lastName}`,
          course: course.title,
          lesson: lesson.title,
          score: attempt.score,
          total: attempt.total,
          finishedAt: attempt.at,
        });
      }
    }
  }

  private async addClass(tables: Tables, cls: Class): Promise<void> {
    const { schoolId } = cls;
    const className = cls.name;
    const students = [...(await this.deps.students.listByClass(schoolId, cls.id))].sort(byName);
    const nameOf = new Map(students.map((student) => [student.id, fullName(student)]));
    const order = new Map(students.map((student, i) => [student.id, i]));
    const byStudent = <T extends { studentId: Student['id'] }>(a: T, b: T) =>
      (order.get(a.studentId) ?? 0) - (order.get(b.studentId) ?? 0);
    const profiles = await this.deps.studentProfiles.findByIds(
      schoolId,
      students.map((s) => s.id),
    );
    const profileOf = new Map(profiles.map((p) => [p.id, p]));
    for (const student of students) {
      const profile = profileOf.get(student.id);
      tables.students.push({
        className,
        student: fullName(student),
        firstName: student.firstName,
        lastName: student.lastName,
        studentNumber: student.studentNumber,
        parentEmail: student.parentEmail,
        accommodations: student.accommodations,
        familyLanguage: student.familyLanguage,
        supports: profile?.supports ?? [],
        interests: profile?.interests ?? [],
      });
    }
    const contacts = await this.deps.studentContacts.findMany(
      schoolId,
      students.map((s) => s.id),
    );
    const contactsOf = new Map(contacts.map((c) => [c.studentId, c]));
    for (const student of students) {
      const saved = contactsOf.get(student.id);
      if (saved === undefined) continue;
      const row = { className, student: fullName(student) };
      for (const g of saved.guardians) {
        tables.contacts.push({
          ...row,
          kind: 'guardian',
          name: g.name,
          relationship: g.relationship,
          email: g.email,
          phones: [g.cellPhone, g.workPhone].filter((p) => p !== null).join(' / '),
          canPickUp: g.canPickUp,
        });
      }
      for (const e of saved.emergency) {
        tables.contacts.push({
          ...row,
          kind: 'emergency',
          name: e.name,
          relationship: e.relationship,
          email: null,
          phones: e.phone,
          canPickUp: null,
        });
      }
    }

    for (const card of await this.deps.familyCards.listByClass(schoolId, cls.id)) {
      tables.familyCards.push({
        className,
        standard: card.standard,
        language: card.language,
        title: card.title,
        meaning: card.meaning,
        steps: card.steps,
        minutes: card.minutes,
        sharedAt: card.sharedAt,
        translations:
          card.translations?.status === 'ready'
            ? card.translations.items.map((item) => item.language)
            : [],
      });
    }

    for (const project of await this.deps.projects.listByClass(schoolId, cls.id)) {
      tables.projects.push({
        className,
        title: project.title,
        standards: project.standards,
        status: project.status,
        scenario: project.scenario,
        createdAt: project.createdAt,
      });
    }

    for (const turn of await this.deps.studyHelperTurns.listByClass(schoolId, cls.id)) {
      tables.studyHelper.push({
        className,
        student: nameOf.get(turn.studentId) ?? '',
        askedAt: turn.createdAt,
        standard: turn.standard,
        message: turn.message,
        kind: turn.kind,
        reply: turn.reply,
      });
    }

    const categories = await this.deps.gradeCategories.listByClass(schoolId, cls.id);
    const categoryName = new Map(categories.map((category) => [category.id, category.name]));
    const assignments = await this.deps.assignments.listByClass(schoolId, cls.id);
    const grades = await this.deps.grades.listByAssignments(
      schoolId,
      assignments.map((a) => a.id),
    );
    for (const assignment of assignments) {
      tables.assignments.push({
        className,
        title: assignment.title,
        category: categoryName.get(assignment.categoryId) ?? '',
        points: assignment.points,
        dueDate: assignment.dueDate,
      });
      for (const grade of grades.filter((g) => g.assignmentId === assignment.id).sort(byStudent)) {
        tables.grades.push({
          className,
          student: nameOf.get(grade.studentId) ?? '',
          assignment: assignment.title,
          status: grade.status,
          score: grade.score,
          comment: grade.comment,
        });
      }
      await this.addAnswers(tables, cls, assignment, nameOf, byStudent);
    }

    for (const session of await this.deps.attendanceSessions.listByClass(schoolId, cls.id)) {
      for (const record of [...session.records].sort(byStudent)) {
        tables.attendance.push({
          className,
          student: nameOf.get(record.studentId) ?? '',
          date: session.date,
          status: record.status,
          minutesLate: record.minutesLate,
          note: record.note,
        });
      }
    }
  }

  private async addAnswers(
    tables: Tables,
    cls: Class,
    assignment: Assignment,
    nameOf: ReadonlyMap<Student['id'], string>,
    byStudent: (a: { studentId: Student['id'] }, b: { studentId: Student['id'] }) => number,
  ): Promise<void> {
    const submissions = await this.deps.submissions.listByAssignment(cls.schoolId, assignment.id);
    for (const submission of [...submissions].sort(byStudent)) {
      assignment.questions.forEach((question, i) => {
        const answer = submission.answers[question.id];
        if (answer === undefined) return;
        tables.answers.push({
          className: cls.name,
          student: nameOf.get(submission.studentId) ?? '',
          assignment: assignment.title,
          question: i + 1,
          prompt: question.prompt,
          answer,
          submittedAt: submission.submittedAt,
          late: submission.late,
        });
      });
    }
  }
}
