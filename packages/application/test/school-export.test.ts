import { describe, expect, it } from 'vitest';
import type { QuestionId, StudyHelperTurnId } from '@thp/domain';
import { aCourse, aCourseAttempt, aFamilyCard, aHelperTurn, aProject } from '@thp/testing';
import {
  SetStudentSupports,
  AddSchoolEvent,
  AnswerConsent,
  PostConsentRequest,
  ArchiveClass,
  CreateSampleClass,
  ExportSchoolData,
  IssueLinks,
  IssuePortalLink,
  PostAnnouncement,
  PostSchoolDocument,
  ReplyToFamily,
  SaveAdmissionSettings,
  SubmitApplication,
  SendFamilyMessage,
  UploadReturnedForm,
  SaveLunchWeek,
  SaveQuestions,
  SubmitAnswers,
  SubmitAttendance,
  UploadCurriculumGuide,
  SaveStudentContacts,
  SendProgressReports,
  SignProgressReport,
} from '../src/index.ts';
import { sampleText } from './sample-text.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, type World } from './world.ts';

type Room = Awaited<ReturnType<typeof gradedClass>>;

/** A class with a graded assignment, a day of attendance and one handed-in answer. */
async function busyClass(world: World, email?: string): Promise<Room> {
  const room = await gradedClass(world, email);
  const quiz = await room.assign('Quiz 1', 'Pruebas cortas', 10, '2026-09-10');
  await room.grade(quiz.id, [
    { studentId: room.ana.id, status: 'graded', score: 9 },
    { studentId: room.ben.id, status: 'missing' },
  ]);
  valueOf(
    await new SubmitAttendance(world).execute({
      actor: room.actor,
      classId: room.cls.id,
      date: '2026-09-01',
      marks: [
        { studentId: room.ana.id, status: 'present' },
        { studentId: room.ben.id, status: 'tardy', minutesLate: 5 },
        { studentId: room.cara.id, status: 'absent' },
      ],
    }),
  );
  valueOf(
    await new SaveQuestions(world).execute({
      actor: room.actor,
      classId: room.cls.id,
      assignmentId: quiz.id,
      questions: [
        { id: 'q1' as QuestionId, type: 'short_answer', prompt: 'Why day and night?', points: 10 },
      ],
    }),
  );
  const links = valueOf(
    await new IssueLinks(world).execute({ actor: room.actor, classId: room.cls.id }),
  );
  const anaLink = links.find((link) => link.student.id === room.ana.id);
  if (anaLink === undefined) throw new Error('no link for Ana');
  valueOf(
    await new SubmitAnswers(world).execute({
      token: anaLink.token,
      assignmentId: quiz.id,
      answers: { q1: 'The Earth turns.' },
    }),
  );
  return room;
}

describe('ExportSchoolData', () => {
  it('gives the owner every table of their school', async () => {
    const world = makeWorld();
    const room = await busyClass(world);

    // Ben's teacher set what helps him learn.
    const ben = (await world.students.listByClass(room.actor.schoolId, room.cls.id)).find(
      (s) => s.firstName === 'Ben',
    );
    if (ben === undefined) throw new Error('no Ben');
    valueOf(
      await new SetStudentSupports(world).execute({
        actor: room.actor,
        classId: room.cls.id,
        studentId: ben.id,
        supports: ['read_aloud'],
        interests: ['Chess'],
      }),
    );

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(data.teachers).toEqual([
      { name: 'Ana López', email: 'ana@school.edu', role: 'teacher' },
    ]);
    expect(data.classes).toEqual([
      {
        name: 'Ciencias 5',
        teacher: 'Ana López',
        subject: null,
        grade: null,
        section: null,
        schoolYear: null,
        archived: false,
      },
    ]);
    expect(data.students.map((s) => s.student)).toEqual([
      'Ben Acosta',
      'Cara Morales',
      'Ana Zayas',
    ]);
    expect(data.students[0]).toEqual({
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      firstName: 'Ben',
      lastName: 'Acosta',
      studentNumber: null,
      parentEmail: null,
      accommodations: null,
      familyLanguage: null,
      supports: ['read_aloud'],
      interests: ['Chess'],
    });
    expect(data.students[1]).toMatchObject({ supports: [], interests: [] });
    expect(data.assignments).toEqual([
      {
        className: 'Ciencias 5',
        title: 'Quiz 1',
        category: 'Pruebas cortas',
        points: 10,
        dueDate: '2026-09-10',
      },
    ]);
    expect(data.grades).toEqual([
      {
        className: 'Ciencias 5',
        student: 'Ben Acosta',
        assignment: 'Quiz 1',
        status: 'missing',
        score: null,
        comment: null,
      },
      {
        className: 'Ciencias 5',
        student: 'Ana Zayas',
        assignment: 'Quiz 1',
        status: 'graded',
        score: 9,
        comment: null,
      },
    ]);
    expect(data.attendance).toEqual([
      {
        className: 'Ciencias 5',
        student: 'Ben Acosta',
        date: '2026-09-01',
        status: 'tardy',
        minutesLate: 5,
        note: null,
      },
      expect.objectContaining({ student: 'Cara Morales', status: 'absent' }),
      expect.objectContaining({ student: 'Ana Zayas', status: 'present' }),
    ]);
    expect(data.answers).toEqual([
      {
        className: 'Ciencias 5',
        student: 'Ana Zayas',
        assignment: 'Quiz 1',
        question: 1,
        prompt: 'Why day and night?',
        answer: 'The Earth turns.',
        submittedAt: world.clock.now(),
        late: false,
      },
    ]);
  });

  it('keeps archived classes and leaves out the made-up sample class', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    valueOf(await new ArchiveClass(world).execute({ actor: room.actor, classId: room.cls.id }));
    await new CreateSampleClass(world).execute({
      actor: room.actor,
      text: sampleText,
      timeZone: 'UTC',
    });

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(data.classes.map((c) => [c.name, c.archived])).toEqual([['Ciencias 5', true]]);
    expect(new Set(data.students.map((s) => s.className))).toEqual(new Set(['Ciencias 5']));
    expect(data.attendance).toEqual([]);
  });

  it('includes each class’s family cards, with whether families see them', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    await world.familyCards.save(
      aFamilyCard({
        schoolId: room.actor.schoolId,
        classId: room.cls.id,
        sharedAt: new Date('2026-09-02T14:05:00Z'),
        translations: {
          status: 'ready',
          languages: ['zh'],
          source: { title: 'x', meaning: 'x', steps: ['x'] },
          items: [{ language: 'zh', title: '分数', meaning: '比较。', steps: ['一'] }],
        },
      }),
    );

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(data.familyCards).toEqual([
      {
        className: 'Ciencias 5',
        standard: 'CCSS.Math.Content.4.NF.A.2',
        language: 'en',
        title: 'Comparing fractions',
        meaning: 'Your child is learning to tell which of two fractions is bigger.',
        steps: ['Cut one sandwich into 4 and one into 8.', 'Ask: is 3/4 or 3/8 more to eat?'],
        minutes: 10,
        sharedAt: new Date('2026-09-02T14:05:00Z'),
        translations: ['zh'],
      },
    ]);
  });

  it('includes every question students asked the study helper, with its reply', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    const asked = { schoolId: room.actor.schoolId, classId: room.cls.id, studentId: room.ana.id };
    await world.studyHelperTurns.enqueue(
      aHelperTurn({ ...asked, id: 'turn-1' as StudyHelperTurnId }),
    );
    await world.studyHelperTurns.answer(
      'turn-1' as StudyHelperTurnId,
      'help',
      'What is half of 8?',
    );
    await world.studyHelperTurns.enqueue(
      aHelperTurn({
        ...asked,
        id: 'turn-2' as StudyHelperTurnId,
        message: 'Help me',
        createdAt: new Date('2026-12-17T15:05:00Z'),
      }),
    );
    await world.studyHelperTurns.answer('turn-2' as StudyHelperTurnId, 'concern', null);

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(data.studyHelper).toEqual([
      {
        className: 'Ciencias 5',
        student: 'Ana Zayas',
        askedAt: new Date('2026-12-17T15:00:00Z'),
        standard: 'CCSS.Math.Content.3.NF.A.1',
        message: 'Why is 1/2 bigger than 1/3?',
        kind: 'help',
        reply: 'What is half of 8?',
      },
      {
        className: 'Ciencias 5',
        student: 'Ana Zayas',
        askedAt: new Date('2026-12-17T15:05:00Z'),
        standard: 'CCSS.Math.Content.3.NF.A.1',
        message: 'Help me',
        kind: 'concern',
        reply: null,
      },
    ]);
  });

  it('includes every real-world project, draft or assigned', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    await world.projects.save(
      aProject({ schoolId: room.actor.schoolId, classId: room.cls.id, ownerId: room.actor.id }),
    );

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(data.projects).toEqual([
      {
        className: 'Ciencias 5',
        title: 'Rebuild the corner store',
        standards: ['3.NF.A.1'],
        status: 'draft',
        scenario: 'After the storm, the corner store needs new shelves. Plan them with fractions.',
        createdAt: new Date('2026-12-18T15:00:00Z'),
      },
    ]);
  });

  it('includes the teachers’ courses with their text, and what students finished', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    const { schoolId } = room.actor;
    await world.courses.save(
      aCourse({ schoolId, teacherId: room.actor.id, classIds: [room.cls.id] }),
    );
    await world.courseAttempts.save(aCourseAttempt({ schoolId, studentId: room.ana.id }));

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(data.courses).toEqual([
      {
        teacher: room.actor.name,
        course: 'Fractions for grade 3',
        subject: 'math',
        grade: '3',
        unit: 'Unit 1',
        lesson: 'What a fraction is',
        standards: ['3.NF.A.1'],
        ready: true,
        text: 'A **fraction** names equal parts of a whole.',
      },
    ]);
    expect(data.courseProgress).toEqual([
      {
        className: 'Ciencias 5',
        student: 'Ana Zayas',
        course: 'Fractions for grade 3',
        lesson: 'What a fraction is',
        score: 2,
        total: 2,
        finishedAt: new Date('2027-01-07T12:00:00Z'),
      },
    ]);
  });

  it("includes the school's curriculum guides, with their text", async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    const text = 'Unit 1: Ecosystems and food webs. Unit 2: The water cycle and weather.';
    valueOf(
      await new UploadCurriculumGuide(world).execute({
        actor: room.actor,
        subject: 'science',
        grade: '5',
        title: 'Science 5 scope and sequence',
        source: { kind: 'text', text },
      }),
    );

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(data.curriculum).toEqual([
      {
        subject: 'science',
        grade: '5',
        title: 'Science 5 scope and sequence',
        sourceName: null,
        text,
      },
    ]);
  });

  it('includes the school’s announcements and calendar, with who posted and for whom', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    valueOf(
      await new PostAnnouncement(world).execute({
        actor: room.actor,
        classId: null,
        title: 'Picture day',
        body: 'Wear a smile.',
        emailFamilies: true,
      }),
    );
    world.clock.advanceBy(60_000);
    valueOf(
      await new PostAnnouncement(world).execute({
        actor: room.actor,
        classId: room.cls.id,
        title: 'Field trip',
        body: 'Bring lunch.',
        emailFamilies: false,
      }),
    );
    valueOf(
      await new AddSchoolEvent(world).execute({
        actor: room.actor,
        details: { kind: 'no_school', title: 'Labor Day', startDate: '2026-09-07' },
      }),
    );

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(data.announcements).toEqual([
      {
        postedAt: new Date('2026-09-01T08:00:00.000Z'),
        audience: null,
        author: 'Ana López',
        title: 'Picture day',
        body: 'Wear a smile.',
        emailed: true,
      },
      {
        postedAt: new Date('2026-09-01T08:01:00.000Z'),
        audience: 'Ciencias 5',
        author: 'Ana López',
        title: 'Field trip',
        body: 'Bring lunch.',
        emailed: false,
      },
    ]);
    expect(data.calendar).toEqual([
      {
        kind: 'no_school',
        title: 'Labor Day',
        startDate: '2026-09-07',
        endDate: '2026-09-07',
        notes: null,
      },
    ]);
  });

  it('includes the school’s lunch menu', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    valueOf(
      await new SaveLunchWeek(world).execute({
        actor: room.actor,
        monday: '2026-08-31',
        days: [{ date: '2026-09-01', menu: 'Tacos', allergyNotes: 'Contains milk' }],
      }),
    );

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(data.lunch).toEqual([
      { date: '2026-09-01', menu: 'Tacos', allergyNotes: 'Contains milk' },
    ]);
  });

  it('includes the school’s documents and the forms families sent back, with their files', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    const pdf = new TextEncoder().encode('%PDF-1.7 slip');
    const photo = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9]);
    const slip = valueOf(
      await new PostSchoolDocument(world).execute({
        actor: room.actor,
        classId: room.cls.id,
        title: 'Trip/slip',
        fileName: 'slip.pdf',
        bytes: pdf,
        mustReturn: true,
      }),
    );
    const { url } = valueOf(
      await new IssuePortalLink(world).execute({
        actor: room.actor,
        classId: room.cls.id,
        studentId: room.ana.id,
      }),
    );
    const sent = valueOf(
      await new UploadReturnedForm(world).execute({
        token: url.split('/p/')[1] ?? '',
        documentId: slip.id,
        fileName: 'signed.jpg',
        bytes: photo,
      }),
    );

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(data.documents).toEqual([
      {
        title: 'Trip/slip',
        audience: 'Ciencias 5',
        postedBy: 'Ana López',
        fileName: 'slip.pdf',
        mustReturn: true,
        postedAt: world.clock.now(),
      },
    ]);
    expect(data.returns).toEqual([
      {
        document: 'Trip/slip',
        className: 'Ciencias 5',
        student: 'Ana Zayas',
        fileName: 'signed.jpg',
        status: 'received',
        note: null,
        uploadedAt: world.clock.now(),
      },
    ]);
    const id = (value: string) => value.slice(0, 8);
    expect(data.files).toEqual([
      { kind: 'document', parts: [`Trip-slip (${id(slip.id)})`, 'slip.pdf'], bytes: pdf },
      {
        kind: 'return',
        parts: ['Ciencias 5', 'Ana Zayas', `Trip-slip (${id(sent.id)}) signed.jpg`],
        bytes: photo,
      },
    ]);
  });

  it('includes every consent answer families gave, with the name they signed', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    const trip = valueOf(
      await new PostConsentRequest(world).execute({
        actor: room.actor,
        classId: room.cls.id,
        kind: 'permission',
        title: 'Museum trip',
        details: 'We visit the museum on Friday.',
        dueDate: null,
      }),
    );
    const { url } = valueOf(
      await new IssuePortalLink(world).execute({
        actor: room.actor,
        classId: room.cls.id,
        studentId: room.ana.id,
      }),
    );
    const token = url.split('/p/')[1] ?? '';
    for (const decision of ['approved', 'declined']) {
      valueOf(
        await new AnswerConsent(world).execute({
          token,
          requestId: trip.id,
          decision,
          signedName: 'Laura Zayas',
        }),
      );
    }

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    const row = {
      request: 'Museum trip',
      kind: 'permission',
      audience: 'Ciencias 5',
      className: 'Ciencias 5',
      student: 'Ana Zayas',
      signedName: 'Laura Zayas',
      answeredAt: world.clock.now(),
    };
    expect(data.consents).toEqual([
      { ...row, decision: 'approved' },
      { ...row, decision: 'declined' },
    ]);
  });

  it('includes every progress report sent, with the name the family signed', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    valueOf(
      await new SendProgressReports(world).execute({
        actor: room.actor,
        classId: room.cls.id,
        title: 'First quarter',
      }),
    );
    const sentAt = world.clock.now();
    const { url } = valueOf(
      await new IssuePortalLink(world).execute({
        actor: room.actor,
        classId: room.cls.id,
        studentId: room.ana.id,
      }),
    );
    const token = url.split('/p/')[1] ?? '';
    const [report] = await world.progressReports.listByStudent(room.ana.schoolId, room.ana.id);
    if (report === undefined) throw new Error('no report');
    world.clock.advanceBy(60_000);
    valueOf(
      await new SignProgressReport(world).execute({
        token,
        reportId: report.id,
        signedName: 'Laura Zayas',
      }),
    );

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    const row = { title: 'First quarter', className: 'Ciencias 5', sentAt };
    expect(data.progress).toEqual([
      { ...row, student: 'Ben Acosta', signedName: null, signedAt: null },
      { ...row, student: 'Cara Morales', signedName: null, signedAt: null },
      { ...row, student: 'Ana Zayas', signedName: 'Laura Zayas', signedAt: world.clock.now() },
    ]);
  });

  it('includes the messages between families and teachers', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    const { url } = valueOf(
      await new IssuePortalLink(world).execute({
        actor: room.actor,
        classId: room.cls.id,
        studentId: room.ana.id,
      }),
    );
    valueOf(
      await new SendFamilyMessage(world).execute({ token: url.split('/p/')[1] ?? '', body: 'Hi' }),
    );
    world.clock.advanceBy(60_000);
    valueOf(
      await new ReplyToFamily(world).execute({
        actor: room.actor,
        studentId: room.ana.id,
        body: 'Hello!',
      }),
    );

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(data.messages).toEqual([
      {
        className: 'Ciencias 5',
        student: 'Ana Zayas',
        from: 'family',
        author: null,
        body: 'Hi',
        sentAt: new Date('2026-09-01T08:00:00.000Z'),
      },
      {
        className: 'Ciencias 5',
        student: 'Ana Zayas',
        from: 'staff',
        author: 'Ana López',
        body: 'Hello!',
        sentAt: new Date('2026-09-01T08:01:00.000Z'),
      },
    ]);
  });

  it('includes applications, one row per child applying', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    const { code } = valueOf(
      await new SaveAdmissionSettings(world).execute({
        actor: room.actor,
        enabled: true,
        grades: ['K'],
        schoolYears: ['2027-2028'],
        welcome: '',
      }),
    );
    const guardian = {
      firstName: 'María',
      middleName: '',
      lastName: 'Rivera',
      email: 'maria@example.com',
      emailConfirm: 'maria@example.com',
      cellPhone: '787-555-0100',
      workPhone: '',
    };
    const child = {
      firstName: 'Luna',
      middleName: '',
      lastName: 'Rivera',
      birthdate: '2021-05-04',
      gender: '',
      grade: 'K',
      schoolYear: '2027-2028',
      currentSchool: '',
      interests: '',
    };
    valueOf(
      await new SubmitApplication(world).execute({
        code,
        address: null,
        language: 'es',
        trap: '',
        form: {
          guardian1: guardian,
          guardian2: {
            ...guardian,
            firstName: '',
            lastName: '',
            email: '',
            emailConfirm: '',
            cellPhone: '',
          },
          address: {
            street: 'Calle Luna 12',
            city: 'San Juan',
            region: 'PR',
            postalCode: '00901',
            country: 'Puerto Rico',
            homePhone: '787-555-0101',
          },
          students: [child, { ...child, firstName: 'Sol', birthdate: '2022-02-02' }],
          heardFrom: 'friend',
          heardDetails: '',
          notes: 'Two siblings',
          consent: true,
        },
      }),
    );

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(data.applications).toEqual([
      {
        submittedAt: world.clock.now(),
        status: 'new',
        guardian: 'María Rivera',
        email: 'maria@example.com',
        phone: '787-555-0100',
        secondGuardian: null,
        address: 'Calle Luna 12, San Juan, PR 00901, Puerto Rico',
        student: 'Luna Rivera',
        birthdate: '2021-05-04',
        grade: 'K',
        schoolYear: '2027-2028',
        notes: 'Two siblings',
        staffNotes: null,
      },
      expect.objectContaining({ student: 'Sol Rivera', birthdate: '2022-02-02' }),
    ]);
  });

  it('includes each student’s guardians, then emergency contacts', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    valueOf(
      await new SaveStudentContacts(world).execute({
        actor: room.actor,
        studentId: room.ana.id,
        form: {
          guardians: [
            {
              name: 'María Zayas',
              relationship: 'mother',
              email: 'maria@example.com',
              cellPhone: '787-555-0100',
              workPhone: '787-555-0102',
              canPickUp: true,
            },
          ],
          emergency: [{ name: 'Rosa Díaz', relationship: 'grandparent', phone: '787-555-0199' }],
        },
      }),
    );
    const data = valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));
    expect(data.contacts).toEqual([
      {
        className: 'Ciencias 5',
        student: 'Ana Zayas',
        kind: 'guardian',
        name: 'María Zayas',
        relationship: 'mother',
        email: 'maria@example.com',
        phones: '787-555-0100 / 787-555-0102',
        canPickUp: true,
      },
      {
        className: 'Ciencias 5',
        student: 'Ana Zayas',
        kind: 'emergency',
        name: 'Rosa Díaz',
        relationship: 'grandparent',
        email: null,
        phones: '787-555-0199',
        canPickUp: null,
      },
    ]);
  });

  it('never includes another school’s data', async () => {
    const world = makeWorld();
    const mine = await gradedClass(world);
    const theirs = await busyClass(world, 'bo@other.edu');
    expect(theirs.actor.schoolId).not.toBe(mine.actor.schoolId);

    const data = valueOf(await new ExportSchoolData(world).execute({ actor: mine.actor }));

    expect(data.teachers.map((t) => t.email)).toEqual(['ana@school.edu']);
    expect(data.classes).toHaveLength(1);
    expect(data.students).toHaveLength(3);
    expect(data.assignments).toEqual([]);
    expect(data.grades).toEqual([]);
    expect(data.attendance).toEqual([]);
    expect(data.answers).toEqual([]);
    expect(data.curriculum).toEqual([]);
    expect(data.announcements).toEqual([]);
    expect(data.calendar).toEqual([]);
    expect(data.lunch).toEqual([]);
    expect(data.documents).toEqual([]);
    expect(data.returns).toEqual([]);
    expect(data.consents).toEqual([]);
    expect(data.files).toEqual([]);
    expect(data.messages).toEqual([]);
    expect(data.applications).toEqual([]);
    expect(data.familyCards).toEqual([]);
    expect(data.studyHelper).toEqual([]);
    expect(data.projects).toEqual([]);
  });

  it('is open to the school’s admins and refused to its other teachers', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);
    const admin = colleagueOf(room.actor, 'school_admin');
    const teacher = colleagueOf(room.actor, 'teacher');
    await world.users.save(admin);
    await world.users.save(teacher);
    const exporter = new ExportSchoolData(world);

    expect(await exporter.isOpenTo(room.actor)).toBe(true);
    expect(await exporter.isOpenTo(admin)).toBe(true);
    expect(await exporter.isOpenTo(teacher)).toBe(false);
    expect((await exporter.execute({ actor: admin })).ok).toBe(true);
    expect(await exporter.execute({ actor: teacher })).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    });
  });

  it('records who downloaded the data, by ID only', async () => {
    const world = makeWorld();
    const room = await gradedClass(world);

    valueOf(await new ExportSchoolData(world).execute({ actor: room.actor }));

    expect(world.auditLog.events).toEqual([
      expect.objectContaining({
        schoolId: room.actor.schoolId,
        actorId: room.actor.id,
        action: 'school_data_exported',
        targetId: null,
        at: world.clock.now(),
      }),
    ]);
  });
});
