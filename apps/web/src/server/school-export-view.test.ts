import { describe, expect, it } from 'vitest';
import type { SchoolExport } from '@thp/application';
import type { LocalDate } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { schoolExportFiles, schoolExportName } from './school-export-view.ts';

const data: SchoolExport = {
  teachers: [{ name: 'Ana López', email: 'ana@school.edu', role: 'school_admin' }],
  classes: [
    {
      name: 'Ciencias 5',
      teacher: 'Ana López',
      subject: 'Ciencias',
      grade: '5',
      section: null,
      schoolYear: '2026-2027',
      archived: true,
    },
  ],
  students: [
    {
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      firstName: 'Ben',
      lastName: 'Acosta',
      studentNumber: '0042',
      parentEmail: 'mom@x.com',
      accommodations: 'Extra time',
      familyLanguage: 'zh',
      supports: ['extra_time', 'visuals'],
      interests: ['Chess', 'Drawing'],
    },
  ],
  assignments: [
    {
      className: 'Ciencias 5',
      title: 'Quiz 1',
      category: 'Quizzes',
      points: 10,
      dueDate: '2026-09-10' as LocalDate,
    },
  ],
  grades: [
    {
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      assignment: 'Quiz 1',
      status: 'graded',
      score: 9.5,
      comment: '=nice',
    },
  ],
  attendance: [
    {
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      date: '2026-09-01' as LocalDate,
      status: 'tardy',
      minutesLate: 5,
      note: null,
    },
  ],
  answers: [
    {
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      assignment: 'Quiz 1',
      question: 1,
      prompt: 'Why day and night?',
      answer: 'The Earth\nturns.',
      submittedAt: new Date('2026-09-02T14:05:00Z'),
      late: false,
    },
  ],
  standards: [
    {
      list: 'Religion K-8',
      code: 'REL.3.1',
      description: 'Names the sacraments',
      subject: 'religion',
      grades: ['3', '4'],
      category: 'reading',
    },
  ],
  curriculum: [
    {
      subject: 'science',
      grade: 'K',
      title: 'Science K',
      sourceName: 'Guide.docx',
      text: 'Unit 1: Weather',
    },
    { subject: 'math', grade: '5', title: 'Math 5', sourceName: null, text: 'Unit 1: Fractions' },
  ],
  announcements: [
    {
      postedAt: new Date('2026-09-02T14:05:00Z'),
      audience: null,
      author: 'Ana López',
      title: 'Picture day',
      body: 'Wear a smile.',
      emailed: true,
    },
    {
      postedAt: new Date('2026-09-03T14:05:00Z'),
      audience: 'Ciencias 5',
      author: 'Ana López',
      title: 'Field trip',
      body: 'Bring lunch.',
      emailed: false,
    },
  ],
  contacts: [
    {
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      kind: 'guardian',
      name: 'María Acosta',
      relationship: 'mother',
      email: 'maria@example.com',
      phones: '787-555-0100',
      canPickUp: true,
    },
    {
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      kind: 'emergency',
      name: 'Rosa Díaz',
      relationship: 'grandparent',
      email: null,
      phones: '787-555-0199',
      canPickUp: null,
    },
  ],
  courses: [
    {
      teacher: 'Ana López',
      course: 'Fractions',
      subject: 'math',
      grade: '3',
      unit: 'Unit 1',
      lesson: 'Halves',
      standards: ['3.NF.A.1', '3.NF.A.2'],
      ready: true,
      text: 'Two equal parts.',
    },
  ],
  courseProgress: [
    {
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      course: 'Fractions',
      lesson: 'Halves',
      score: 2,
      total: 3,
      finishedAt: new Date('2026-09-02T14:05:00Z'),
    },
  ],
  projects: [
    {
      className: 'Ciencias 5',
      title: 'Shelves for the store',
      standards: ['3.NF.A.1', '3.NF.A.2'],
      status: 'assigned',
      scenario: 'The store needs shelves.',
      createdAt: new Date('2026-09-02T14:05:00Z'),
    },
  ],
  studyHelper: [
    {
      className: 'Ciencias 5',
      student: 'Ana Zayas',
      askedAt: new Date('2026-09-02T14:05:00Z'),
      standard: '3.NF.A.1',
      message: 'Why is 1/2 bigger?',
      kind: 'help',
      reply: 'Which slice is bigger?',
    },
    {
      className: 'Ciencias 5',
      student: 'Ana Zayas',
      askedAt: new Date('2026-09-02T14:06:00Z'),
      standard: '3.NF.A.1',
      message: 'Help me',
      kind: 'concern',
      reply: null,
    },
  ],
  familyCards: [
    {
      className: 'Ciencias 5',
      standard: 'CCSS.Math.Content.4.NF.A.2',
      language: 'en',
      title: 'Comparing fractions',
      meaning: 'Which fraction is bigger.',
      steps: ['Cut a sandwich.', 'Ask which is bigger.'],
      minutes: 10,
      sharedAt: new Date('2026-09-02T14:05:00Z'),
      translations: ['es', 'zh'],
    },
  ],
  applications: [
    {
      submittedAt: new Date('2026-09-05T14:05:00Z'),
      status: 'in_review',
      guardian: 'María Rivera',
      email: 'maria@example.com',
      phone: '787-555-0100',
      secondGuardian: null,
      address: 'Calle Luna 12, San Juan, PR 00901, Puerto Rico',
      student: 'Luna Rivera',
      birthdate: '2021-05-04' as LocalDate,
      grade: 'PK',
      schoolYear: '2027-2028',
      notes: null,
      staffNotes: 'Tour on Monday',
    },
  ],
  messages: [
    {
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      from: 'family',
      author: null,
      body: 'Ben is sick.',
      sentAt: new Date('2026-09-04T14:05:00Z'),
    },
    {
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      from: 'staff',
      author: 'Ana López',
      body: 'Get well soon!',
      sentAt: new Date('2026-09-04T15:05:00Z'),
    },
  ],
  documents: [
    {
      title: 'Field trip',
      audience: null,
      postedBy: 'Ana López',
      fileName: 'slip.pdf',
      mustReturn: true,
      postedAt: new Date('2026-09-02T14:05:00Z'),
    },
  ],
  returns: [
    {
      document: 'Field trip',
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      fileName: 'signed.jpg',
      status: 'changes_requested',
      note: 'Sign page 2',
      uploadedAt: new Date('2026-09-03T14:05:00Z'),
    },
  ],
  consents: [
    {
      request: 'Photo release',
      kind: 'data_consent',
      audience: null,
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      decision: 'approved',
      signedName: 'María Acosta',
      answeredAt: new Date('2026-09-03T15:05:00Z'),
    },
  ],
  progress: [
    {
      title: 'First quarter',
      className: 'Ciencias 5',
      student: 'Ben Acosta',
      sentAt: new Date('2026-09-03T15:05:00Z'),
      signedName: 'María Acosta',
      signedAt: new Date('2026-09-04T15:05:00Z'),
    },
  ],
  files: [
    { kind: 'document', parts: ['Field trip (doc-1)', 'slip.pdf'], bytes: new Uint8Array([37]) },
    {
      kind: 'return',
      parts: ['Ciencias 5', 'Ben Acosta', 'Field trip (ret-1) signed.jpg'],
      bytes: new Uint8Array([255]),
    },
  ],
  lunch: [{ date: '2026-09-01' as LocalDate, menu: 'Tacos', allergyNotes: 'Contains milk' }],
  calendar: [
    {
      kind: 'no_school',
      title: 'Labor Day',
      startDate: '2026-09-07' as LocalDate,
      endDate: '2026-09-07' as LocalDate,
      notes: null,
    },
  ],
};

const lines = (text: string | undefined) => (text ?? '').replace(/^\uFEFF/u, '').split('\r\n');

describe('schoolExportFiles', () => {
  it('writes one spreadsheet per table, headers and values in the person’s language', () => {
    const files = schoolExportFiles(data, createTranslator('en'), 'America/Puerto_Rico');
    const file = (name: string) => {
      const found = files.find((f) => f.name === name);
      return found !== undefined && 'text' in found ? found.text : undefined;
    };

    expect(files.map((f) => f.name)).toEqual([
      'teachers.csv',
      'classes.csv',
      'students.csv',
      'assignments.csv',
      'grades.csv',
      'attendance.csv',
      'student-answers.csv',
      'curriculum.csv',
      'standards.csv',
      'announcements.csv',
      'school-calendar.csv',
      'lunch-menu.csv',
      'documents.csv',
      'returned-forms.csv',
      'family-consent.csv',
      'progress-reports.csv',
      'messages.csv',
      'contacts.csv',
      'applications.csv',
      'projects.csv',
      'courses.csv',
      'course-progress.csv',
      'study-helper.csv',
      'family-cards.csv',
      'documents/Field trip (doc-1)/slip.pdf',
      'returned-forms/Ciencias 5/Ben Acosta/Field trip (ret-1) signed.jpg',
    ]);
    expect(lines(file('documents.csv'))).toEqual([
      'Title,For,Posted by,File,Families must return it,Posted',
      'Field trip,Whole school,Ana López,slip.pdf,Yes,2026-09-02 10:05',
      '',
    ]);
    expect(lines(file('returned-forms.csv'))).toEqual([
      'Document,Class,Student,File,Status,Note to the family,Sent',
      'Field trip,Ciencias 5,Ben Acosta,signed.jpg,Changes requested,Sign page 2,2026-09-03 10:05',
      '',
    ]);
    expect(lines(file('family-consent.csv'))).toEqual([
      'Request,Type,For,Class,Student,Answer,Signed by,Answered',
      'Photo release,Student information,Whole school,Ciencias 5,Ben Acosta,Approved,María Acosta,2026-09-03 11:05',
      '',
    ]);
    expect(lines(file('progress-reports.csv'))).toEqual([
      'Report,Class,Student,Sent,Signed by,Signed',
      'First quarter,Ciencias 5,Ben Acosta,2026-09-03 11:05,María Acosta,2026-09-04 11:05',
      '',
    ]);
    expect(lines(file('messages.csv'))).toEqual([
      'Class,Student,From,Sent by,Message,Sent',
      'Ciencias 5,Ben Acosta,Family,,Ben is sick.,2026-09-04 10:05',
      'Ciencias 5,Ben Acosta,School,Ana López,Get well soon!,2026-09-04 11:05',
      '',
    ]);
    expect(lines(file('contacts.csv'))).toEqual([
      'Class,Student,Type,Name,Relationship,Email,Phones,May pick the child up',
      'Ciencias 5,Ben Acosta,Parent or guardian,María Acosta,Mother,maria@example.com,787-555-0100,Yes',
      'Ciencias 5,Ben Acosta,Emergency contact,Rosa Díaz,Grandparent,,787-555-0199,',
      '',
    ]);
    expect(lines(file('projects.csv'))).toEqual([
      'Class,Title,Standards,Status,Problem,Drafted',
      'Ciencias 5,Shelves for the store,3.NF.A.1; 3.NF.A.2,Assigned,The store needs shelves.,2026-09-02 10:05',
      '',
    ]);
    expect(lines(file('courses.csv'))).toEqual([
      'Teacher,Course,Subject,Grade,Unit,Lesson,Standards,Ready,Text',
      'Ana López,Fractions,Mathematics,3,Unit 1,Halves,3.NF.A.1; 3.NF.A.2,Yes,Two equal parts.',
      '',
    ]);
    expect(lines(file('course-progress.csv'))).toEqual([
      'Class,Student,Course,Lesson,Right,Questions,Finished on',
      'Ciencias 5,Ben Acosta,Fractions,Halves,2,3,2026-09-02 10:05',
      '',
    ]);
    expect(lines(file('study-helper.csv'))).toEqual([
      'Class,Student,Asked,Standard,Question,Kind,Reply',
      'Ciencias 5,Ana Zayas,2026-09-02 10:05,3.NF.A.1,Why is 1/2 bigger?,Helped,Which slice is bigger?',
      'Ciencias 5,Ana Zayas,2026-09-02 10:06,3.NF.A.1,Help me,Wellbeing concern,',
      '',
    ]);
    expect(lines(file('family-cards.csv'))).toEqual([
      'Class,Standard,Language,Skill in plain words,What it means,Try this at home,About how many minutes,Shared with families,Translations for families',
      'Ciencias 5,CCSS.Math.Content.4.NF.A.2,English,Comparing fractions,Which fraction is bigger.,Cut a sandwich.; Ask which is bigger.,10,2026-09-02 10:05,Español; 中文',
      '',
    ]);
    expect(lines(file('applications.csv'))).toEqual([
      'Sent,Status,Parent or guardian,Email,Phone,Second parent or guardian,Home address,Student,Birthdate,Grade,School year,Family notes,School notes',
      '2026-09-05 10:05,In review,María Rivera,maria@example.com,787-555-0100,,"Calle Luna 12, San Juan, PR 00901, Puerto Rico",Luna Rivera,2021-05-04,Pre-K,2027-2028,,Tour on Monday',
      '',
    ]);
    expect(files.find((f) => f.name.endsWith('signed.jpg'))).toEqual({
      name: 'returned-forms/Ciencias 5/Ben Acosta/Field trip (ret-1) signed.jpg',
      bytes: new Uint8Array([255]),
    });
    expect(lines(file('teachers.csv'))).toEqual([
      'Name,Email,Role',
      'Ana López,ana@school.edu,School admin',
      '',
    ]);
    expect(lines(file('classes.csv'))[1]).toBe('Ciencias 5,Ana López,Ciencias,5,,2026-2027,Yes');
    expect(lines(file('students.csv'))[1]).toBe(
      'Ciencias 5,Ben,Acosta,0042,mom@x.com,Extra time,zh,Extra time; Visuals,Chess; Drawing',
    );
    expect(lines(file('assignments.csv'))[1]).toBe('Ciencias 5,Quiz 1,Quizzes,10,2026-09-10');
    expect(lines(file('grades.csv'))[1]).toBe("Ciencias 5,Ben Acosta,Quiz 1,Graded,9.5,'=nice");
    expect(lines(file('attendance.csv'))[1]).toBe('Ciencias 5,Ben Acosta,2026-09-01,Tardy,5,');
    expect(lines(file('standards.csv'))[1]).toContain('REL.3.1');
    expect(lines(file('curriculum.csv'))).toEqual([
      'Subject,Grade level,Title,File,Text',
      'Science,Kindergarten,Science K,Guide.docx,Unit 1: Weather',
      'Mathematics,5,Math 5,,Unit 1: Fractions',
      '',
    ]);
    expect(lines(file('announcements.csv'))).toEqual([
      'Posted,For,Posted by,Title,Message,Emailed to families',
      '2026-09-02 10:05,Whole school,Ana López,Picture day,Wear a smile.,Yes',
      '2026-09-03 10:05,Ciencias 5,Ana López,Field trip,Bring lunch.,No',
      '',
    ]);
    expect(lines(file('school-calendar.csv'))).toEqual([
      'Type,Name,First day,Last day,Notes (optional)',
      'No school,Labor Day,2026-09-07,2026-09-07,',
      '',
    ]);
    expect(lines(file('lunch-menu.csv'))).toEqual([
      'Day,Menu,Allergy notes',
      '2026-09-01,Tacos,Contains milk',
      '',
    ]);
    expect(file('student-answers.csv')).toContain(
      'Ciencias 5,Ben Acosta,Quiz 1,1,Why day and night?,"The Earth\nturns.",2026-09-02 10:05,No',
    );
  });

  it('translates the headers and labels, and starts every file with the UTF-8 mark', () => {
    const files = schoolExportFiles(data, createTranslator('es'), 'UTC');

    const texts = files.flatMap((f) => ('text' in f ? [f] : []));
    expect(texts.every((f) => f.text.startsWith('\uFEFF'))).toBe(true);
    expect(texts.find((f) => f.name === 'calificaciones.csv')?.text).toContain('Calificado');
    expect(texts.find((f) => f.name === 'asistencia.csv')?.text).toContain('Tardanza');
  });
});

describe('schoolExportName', () => {
  it('names the download after the school data and the day', () => {
    expect(schoolExportName(createTranslator('en'), '2026-11-18')).toBe(
      'TeacherHubPro school data 2026-11-18.zip',
    );
  });
});
