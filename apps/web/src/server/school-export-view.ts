import type { SchoolExport } from '@thp/application';
import { localeInfo, type Translate } from '@thp/i18n';
import type { ZipEntry } from '@thp/ports';
import { csvText } from './csv.ts';

const text = (value: string | number | null): string => (value === null ? '' : String(value));

/** "2026-09-02 10:05" in the person's time zone: sorts well and every spreadsheet reads it. */
function localDateTime(at: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(at);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')} ${part('hour')}:${part('minute')}`;
}

/** The school's data as one CSV file per table, headers and labels in the person's language. */
export function schoolExportFiles(data: SchoolExport, t: Translate, timeZone: string): ZipEntry[] {
  const yesNo = (value: boolean) => t(value ? 'schoolExport.yes' : 'schoolExport.no');
  const file = (name: string, rows: string[][]): ZipEntry => ({
    name: `${name}.csv`,
    text: csvText(rows),
  });
  return [
    file(t('schoolExport.file_teachers'), [
      [t('schoolExport.col_name'), t('schoolExport.col_email'), t('schoolExport.col_role')],
      ...data.teachers.map((row) => [row.name, row.email, t(`admin.role_${row.role}`)]),
    ]),
    file(t('schoolExport.file_classes'), [
      [
        t('schoolExport.col_class'),
        t('schoolExport.col_teacher'),
        t('schoolExport.col_subject'),
        t('schoolExport.col_gradeLevel'),
        t('schoolExport.col_section'),
        t('schoolExport.col_schoolYear'),
        t('schoolExport.col_archived'),
      ],
      ...data.classes.map((row) => [
        row.name,
        row.teacher,
        text(row.subject),
        text(row.grade),
        text(row.section),
        text(row.schoolYear),
        yesNo(row.archived),
      ]),
    ]),
    file(t('schoolExport.file_students'), [
      [
        t('schoolExport.col_class'),
        t('schoolExport.col_firstName'),
        t('schoolExport.col_lastName'),
        t('schoolExport.col_studentNumber'),
        t('schoolExport.col_parentEmail'),
        t('schoolExport.col_accommodations'),
        t('students.familyLanguage'),
        t('skills.supportsTitle'),
        t('skills.interestsTitle'),
      ],
      ...data.students.map((row) => [
        row.className,
        row.firstName,
        row.lastName,
        text(row.studentNumber),
        text(row.parentEmail),
        text(row.accommodations),
        text(row.familyLanguage),
        row.supports.map((support) => t(`skills.support_${support}`)).join('; '),
        row.interests.join('; '),
      ]),
    ]),
    file(t('schoolExport.file_assignments'), [
      [
        t('schoolExport.col_class'),
        t('schoolExport.col_assignment'),
        t('schoolExport.col_category'),
        t('schoolExport.col_points'),
        t('schoolExport.col_dueDate'),
      ],
      ...data.assignments.map((row) => [
        row.className,
        row.title,
        row.category,
        text(row.points),
        text(row.dueDate),
      ]),
    ]),
    file(t('schoolExport.file_grades'), [
      [
        t('schoolExport.col_class'),
        t('schoolExport.col_student'),
        t('schoolExport.col_assignment'),
        t('schoolExport.col_status'),
        t('schoolExport.col_score'),
        t('schoolExport.col_comment'),
      ],
      ...data.grades.map((row) => [
        row.className,
        row.student,
        row.assignment,
        t(`gradebook.status_${row.status}`),
        text(row.score),
        text(row.comment),
      ]),
    ]),
    file(t('schoolExport.file_attendance'), [
      [
        t('schoolExport.col_class'),
        t('schoolExport.col_student'),
        t('schoolExport.col_date'),
        t('schoolExport.col_status'),
        t('schoolExport.col_minutesLate'),
        t('schoolExport.col_note'),
      ],
      ...data.attendance.map((row) => [
        row.className,
        row.student,
        row.date,
        t(`attendance.status_${row.status}`),
        text(row.minutesLate),
        text(row.note),
      ]),
    ]),
    file(t('schoolExport.file_answers'), [
      [
        t('schoolExport.col_class'),
        t('schoolExport.col_student'),
        t('schoolExport.col_assignment'),
        t('schoolExport.col_questionNumber'),
        t('schoolExport.col_question'),
        t('schoolExport.col_answer'),
        t('schoolExport.col_handedIn'),
        t('schoolExport.col_late'),
      ],
      ...data.answers.map((row) => [
        row.className,
        row.student,
        row.assignment,
        text(row.question),
        row.prompt,
        row.answer,
        localDateTime(row.submittedAt, timeZone),
        yesNo(row.late),
      ]),
    ]),
    file(t('schoolExport.file_curriculum'), [
      [
        t('schoolExport.col_subject'),
        t('schoolExport.col_gradeLevel'),
        t('schoolExport.col_title'),
        t('schoolExport.col_source'),
        t('schoolExport.col_text'),
      ],
      ...data.curriculum.map((row) => [
        t(`assistant.subject_${row.subject}`),
        row.grade === 'K' ? t('drafts.grade_K') : row.grade,
        row.title,
        text(row.sourceName),
        row.text,
      ]),
    ]),
    file(t('ownStandards.exportFile'), [
      [
        t('ownStandards.name'),
        t('ownStandards.col_code'),
        t('ownStandards.col_description'),
        t('ownStandards.col_subject'),
        t('ownStandards.col_grade'),
        t('ownStandards.col_category'),
      ],
      ...data.standards.map((row) => [
        row.list,
        row.code,
        row.description,
        t(`assistant.subject_${row.subject}`),
        row.grades.join(', '),
        row.category === null ? '' : t(`planner.domain_${row.category}`),
      ]),
    ]),
    file(t('schoolNews.file_announcements'), [
      [
        t('schoolNews.col_posted'),
        t('schoolNews.col_audience'),
        t('schoolNews.col_author'),
        t('schoolNews.title'),
        t('schoolNews.message'),
        t('schoolNews.col_emailed'),
      ],
      ...data.announcements.map((row) => [
        localDateTime(row.postedAt, timeZone),
        row.audience ?? t('schoolNews.forSchool'),
        row.author,
        row.title,
        row.body,
        yesNo(row.emailed),
      ]),
    ]),
    file(t('schoolNews.file_calendar'), [
      [
        t('schoolNews.kind'),
        t('schoolNews.eventTitle'),
        t('schoolNews.startDate'),
        t('schoolNews.col_lastDay'),
        t('schoolNews.notes'),
      ],
      ...data.calendar.map((row) => [
        t(`schoolNews.kind_${row.kind}`),
        row.title,
        row.startDate,
        row.endDate,
        text(row.notes),
      ]),
    ]),
    file(t('lunchMenu.file'), [
      [t('lunchMenu.col_day'), t('lunchMenu.menu'), t('lunchMenu.allergyNotes')],
      ...data.lunch.map((row) => [row.date, row.menu, text(row.allergyNotes)]),
    ]),
    file(t('documents.fileDocuments'), [
      [
        t('documents.title'),
        t('schoolNews.col_audience'),
        t('schoolNews.col_author'),
        t('documents.col_file'),
        t('documents.mustReturn'),
        t('schoolNews.col_posted'),
      ],
      ...data.documents.map((row) => [
        row.title,
        row.audience ?? t('schoolNews.forSchool'),
        row.postedBy,
        row.fileName,
        yesNo(row.mustReturn),
        localDateTime(row.postedAt, timeZone),
      ]),
    ]),
    file(t('documents.fileReturns'), [
      [
        t('documents.col_document'),
        t('schoolExport.col_class'),
        t('documents.col_student'),
        t('documents.col_file'),
        t('documents.col_status'),
        t('documents.col_note'),
        t('documents.col_sent'),
      ],
      ...data.returns.map((row) => [
        row.document,
        row.className,
        row.student,
        row.fileName,
        t(`documents.status_${row.status}`),
        text(row.note),
        localDateTime(row.uploadedAt, timeZone),
      ]),
    ]),
    file(t('consent.file'), [
      [
        t('consent.col_request'),
        t('consent.kind'),
        t('schoolNews.col_audience'),
        t('schoolExport.col_class'),
        t('consent.col_student'),
        t('consent.col_answer'),
        t('consent.col_signedBy'),
        t('consent.col_answered'),
      ],
      ...data.consents.map((row) => [
        row.request,
        t(`consent.badge_${row.kind}`),
        row.audience ?? t('schoolNews.forSchool'),
        row.className,
        row.student,
        t(`consent.status_${row.decision}`),
        row.signedName,
        localDateTime(row.answeredAt, timeZone),
      ]),
    ]),
    file(t('progress.file'), [
      [
        t('progress.col_report'),
        t('schoolExport.col_class'),
        t('consent.col_student'),
        t('documents.col_sent'),
        t('consent.col_signedBy'),
        t('progress.col_signed'),
      ],
      ...data.progress.map((row) => [
        row.title,
        row.className,
        row.student,
        localDateTime(row.sentAt, timeZone),
        text(row.signedName),
        row.signedAt === null ? '' : localDateTime(row.signedAt, timeZone),
      ]),
    ]),
    file(t('familyMessages.file'), [
      [
        t('schoolExport.col_class'),
        t('documents.col_student'),
        t('familyMessages.col_from'),
        t('familyMessages.col_author'),
        t('familyMessages.col_message'),
        t('documents.col_sent'),
      ],
      ...data.messages.map((row) => [
        row.className,
        row.student,
        t(`familyMessages.from_${row.from}`),
        text(row.author),
        row.body,
        localDateTime(row.sentAt, timeZone),
      ]),
    ]),
    file(t('contacts.file'), [
      [
        t('schoolExport.col_class'),
        t('contacts.col_student'),
        t('contacts.col_kind'),
        t('contacts.name'),
        t('contacts.relationship'),
        t('contacts.email'),
        t('contacts.col_phones'),
        t('contacts.canPickUp'),
      ],
      ...data.contacts.map((row) => [
        row.className,
        row.student,
        t(`contacts.kind_${row.kind}`),
        row.name,
        t(`contacts.rel_${row.relationship}`),
        text(row.email),
        row.phones,
        row.canPickUp === null ? '' : t(row.canPickUp ? 'contacts.yes' : 'contacts.no'),
      ]),
    ]),
    file(t('admissions.file'), [
      [
        t('documents.col_sent'),
        t('admissions.col_status'),
        t('admissions.col_guardian'),
        t('admissions.email'),
        t('admissions.col_phone'),
        t('admissions.col_secondGuardian'),
        t('admissions.col_address'),
        t('documents.col_student'),
        t('admissions.birthdate'),
        t('admissions.grade'),
        t('admissions.schoolYear'),
        t('admissions.col_familyNotes'),
        t('admissions.staffNotes'),
      ],
      ...data.applications.map((row) => [
        localDateTime(row.submittedAt, timeZone),
        t(`admissions.status_${row.status}`),
        row.guardian,
        row.email,
        text(row.phone),
        text(row.secondGuardian),
        row.address,
        row.student,
        row.birthdate,
        t(`admissions.grade_${row.grade}`),
        row.schoolYear,
        text(row.notes),
        text(row.staffNotes),
      ]),
    ]),
    file(t('skills.file_projects'), [
      [
        t('schoolExport.col_class'),
        t('skills.projectColTitle'),
        t('skills.projectColStandards'),
        t('skills.projectColStatus'),
        t('skills.projectColScenario'),
        t('skills.projectColCreated'),
      ],
      ...data.projects.map((row) => [
        row.className,
        row.title,
        row.standards.join('; '),
        t(`skills.projectStatus_${row.status}`),
        row.scenario,
        localDateTime(row.createdAt, timeZone),
      ]),
    ]),
    file(t('courses.file'), [
      [
        t('courses.colTeacher'),
        t('courses.colCourse'),
        t('assistant.subject'),
        t('assistant.grade'),
        t('courses.colUnit'),
        t('courses.colLesson'),
        t('courses.colStandards'),
        t('courses.colReady'),
        t('courses.colText'),
      ],
      ...data.courses.map((row) => [
        row.teacher,
        row.course,
        t(`assistant.subject_${row.subject}`),
        row.grade,
        row.unit,
        row.lesson,
        row.standards.join('; '),
        t(row.ready ? 'courses.yes' : 'courses.no'),
        row.text,
      ]),
    ]),
    file(t('courses.fileProgress'), [
      [
        t('schoolExport.col_class'),
        t('schoolExport.col_student'),
        t('courses.colCourse'),
        t('courses.colLesson'),
        t('courses.colScore'),
        t('courses.colTotal'),
        t('courses.colFinished'),
      ],
      ...data.courseProgress.map((row) => [
        row.className,
        row.student,
        row.course,
        row.lesson,
        String(row.score),
        String(row.total),
        localDateTime(row.finishedAt, timeZone),
      ]),
    ]),
    file(t('skills.file_studyHelper'), [
      [
        t('schoolExport.col_class'),
        t('schoolExport.col_student'),
        t('skills.helperColAsked'),
        t('skills.standard'),
        t('skills.helperColQuestion'),
        t('skills.helperColKind'),
        t('skills.helperColReply'),
      ],
      ...data.studyHelper.map((row) => [
        row.className,
        row.student,
        localDateTime(row.askedAt, timeZone),
        row.standard,
        row.message,
        row.kind === null ? '' : t(`skills.helperKind_${row.kind}`),
        row.reply ?? '',
      ]),
    ]),
    file(t('skills.file_familyCards'), [
      [
        t('schoolExport.col_class'),
        t('skills.standard'),
        t('language.label'),
        t('skills.familyCardFieldTitle'),
        t('skills.familyCardFieldMeaning'),
        t('skills.familyCardFieldSteps'),
        t('skills.familyCardFieldMinutes'),
        t('skills.familyCardShared'),
        t('skills.familyCardTranslations'),
      ],
      ...data.familyCards.map((row) => [
        row.className,
        row.standard,
        localeInfo[row.language].nativeName,
        row.title,
        row.meaning,
        row.steps.join('; '),
        String(row.minutes),
        row.sharedAt === null ? '' : localDateTime(row.sharedAt, timeZone),
        row.translations.map((language) => localeInfo[language].nativeName).join('; '),
      ]),
    ]),
    ...data.files.map((item) => ({
      name: [
        t(item.kind === 'document' ? 'documents.fileDocuments' : 'documents.fileReturns'),
        ...item.parts,
      ].join('/'),
      bytes: item.bytes,
    })),
  ];
}

/** The download's file name, e.g. "TeacherHubPro school data 2026-11-18.zip". */
export function schoolExportName(t: Translate, day: string): string {
  return `${t('schoolExport.zipName', { date: day })}.zip`;
}
