import { parseEmail } from '../shared/email.ts';
import type { Id, SchoolId } from '../shared/ids.ts';
import { isLanguage, type Language } from '../shared/language.ts';
import { addDays, parseLocalDate, type LocalDate } from '../shared/local-date.ts';
import { parsePhone } from '../shared/phone.ts';
import { err, ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, requiredText, type ValidationError } from '../shared/validation.ts';
import { gradeLevels } from '../standards/common-core.ts';

export type ApplicationId = Id<'Application'>;

/** Pre-K and the school grades a family can apply for. */
export const admissionGrades = ['PK', ...gradeLevels] as const;
export type AdmissionGrade = (typeof admissionGrades)[number];

export const maxApplicants = 5;
export const maxSchoolYears = 5;
export const maxWelcomeLength = 500;
export const maxApplicationNoteLength = 2000;
/** A declined application is deleted this many days after the decision. */
export const declinedRetentionDays = 180;
/** An enrolled application is deleted this many days after enrolling (the roster has the child). */
export const enrolledRetentionDays = 365;

/** How a family heard about the school. */
export const heardFromOptions = ['friend', 'social', 'search', 'event', 'school', 'other'] as const;
export type HeardFrom = (typeof heardFromOptions)[number];

/** Optional: a family may prefer not to say. */
export const applicantGenders = ['female', 'male', 'other', 'unspecified'] as const;
export type ApplicantGender = (typeof applicantGenders)[number];

export const applicationStatuses = ['new', 'in_review', 'accepted', 'declined'] as const;
export type ApplicationStatus = (typeof applicationStatuses)[number];

const isOneOf = <T extends string>(values: readonly T[], value: string): value is T =>
  (values as readonly string[]).includes(value);

/** A school's online applications: whether they are open, at which link, for which grades. */
export interface AdmissionSettings {
  readonly schoolId: SchoolId;
  readonly enabled: boolean;
  /** The random part of the public link (/apply/{code}); a new one stops the old link. */
  readonly code: string;
  readonly grades: readonly AdmissionGrade[];
  /** Like "2027-2028". */
  readonly schoolYears: readonly string[];
  /** The school's own message on the form, in English (shown to families in every language but Spanish). */
  readonly welcome: string | null;
  /** The same message in Spanish, for families reading the form in Spanish. */
  readonly welcomeEs: string | null;
  readonly updatedAt: Date;
}

/** "2027-2028": a year and the next one. */
const isSchoolYear = (value: string): boolean => {
  const match = /^(\d{4})-(\d{4})$/u.exec(value);
  return match !== null && Number(match[2]) === Number(match[1]) + 1;
};

export function createAdmissionSettings(input: {
  readonly schoolId: SchoolId;
  readonly enabled: boolean;
  readonly code: string;
  readonly grades: readonly string[];
  readonly schoolYears: readonly string[];
  readonly welcome: string | null;
  readonly welcomeEs?: string | null;
  readonly updatedAt: Date;
}): Result<AdmissionSettings, ValidationError> {
  if (input.grades.length === 0) return invalid('grades', 'required');
  const grades = admissionGrades.filter((g) => input.grades.includes(g));
  if (grades.length !== new Set(input.grades).size) return invalid('grades', 'invalid_format');
  const years = [...new Set(input.schoolYears.map((y) => y.trim()).filter((y) => y !== ''))];
  if (years.length === 0) return invalid('schoolYears', 'required');
  if (years.length > maxSchoolYears) return invalid('schoolYears', 'too_long');
  if (!years.every(isSchoolYear)) return invalid('schoolYears', 'invalid_format');
  const welcome = optionalText('welcome', input.welcome, maxWelcomeLength);
  if (!welcome.ok) return welcome;
  const welcomeEs = optionalText('welcomeEs', input.welcomeEs ?? null, maxWelcomeLength);
  if (!welcomeEs.ok) return welcomeEs;
  return ok({
    schoolId: input.schoolId,
    enabled: input.enabled,
    code: input.code,
    grades,
    schoolYears: years.sort(),
    welcome: welcome.value,
    welcomeEs: welcomeEs.value,
    updatedAt: input.updatedAt,
  });
}

/**
 * The school's message for a family reading the form in `language`: Spanish readers get the
 * Spanish one, everyone else the English one; when only one is written, everyone sees it.
 */
export function welcomeFor(
  messages: Pick<AdmissionSettings, 'welcome' | 'welcomeEs'>,
  language: string,
): string | null {
  return language === 'es'
    ? (messages.welcomeEs ?? messages.welcome)
    : (messages.welcome ?? messages.welcomeEs);
}

export interface Guardian {
  readonly firstName: string;
  readonly middleName: string | null;
  readonly lastName: string;
  readonly email: string;
  readonly cellPhone: string | null;
  readonly workPhone: string | null;
}

export interface HomeAddress {
  readonly street: string;
  readonly city: string;
  readonly region: string;
  readonly postalCode: string;
  readonly country: string;
  readonly homePhone: string;
}

/** A child applying. No email of their own: students are minors. */
export interface Applicant {
  readonly firstName: string;
  readonly middleName: string | null;
  readonly lastName: string;
  readonly birthdate: LocalDate;
  readonly gender: ApplicantGender;
  readonly grade: AdmissionGrade;
  readonly schoolYear: string;
  readonly currentSchool: string | null;
  readonly interests: string | null;
}

/** A family's application, kept only to review it (and deleted after a while). */
export interface Application {
  readonly id: ApplicationId;
  readonly schoolId: SchoolId;
  readonly status: ApplicationStatus;
  /** One or two. */
  readonly guardians: readonly Guardian[];
  readonly address: HomeAddress;
  readonly students: readonly Applicant[];
  readonly heardFrom: HeardFrom | null;
  readonly heardDetails: string | null;
  readonly notes: string | null;
  /** The language the family filled the form in: the school writes back in it. */
  readonly language: Language;
  readonly submittedAt: Date;
  /** When it was accepted or declined. */
  readonly decidedAt: Date | null;
  /** The school's own notes; never shown to the family. */
  readonly staffNotes: string | null;
  /** When its children were added to class rosters. */
  readonly enrolledAt: Date | null;
}

/** The form as typed, every field a string. */
export interface GuardianForm {
  readonly firstName: string;
  readonly middleName: string;
  readonly lastName: string;
  readonly email: string;
  readonly emailConfirm: string;
  readonly cellPhone: string;
  readonly workPhone: string;
}

export interface ApplicationForm {
  readonly guardian1: GuardianForm;
  readonly guardian2: GuardianForm;
  readonly address: {
    readonly street: string;
    readonly city: string;
    readonly region: string;
    readonly postalCode: string;
    readonly country: string;
    readonly homePhone: string;
  };
  readonly students: readonly {
    readonly firstName: string;
    readonly middleName: string;
    readonly lastName: string;
    readonly birthdate: string;
    readonly gender: string;
    readonly grade: string;
    readonly schoolYear: string;
    readonly currentSchool: string;
    readonly interests: string;
  }[];
  readonly heardFrom: string;
  readonly heardDetails: string;
  readonly notes: string;
  readonly consent: boolean;
}

/** Puts a field's place in the form in front of its name: "students.0" + "grade". */
const within = <T>(
  prefix: string,
  result: Result<T, ValidationError>,
): Result<T, ValidationError> =>
  result.ok ? result : err({ ...result.error, field: `${prefix}.${result.error.field}` });

const phone = parsePhone;

function guardian(form: GuardianForm): Result<Guardian, ValidationError> {
  const firstName = requiredText('firstName', form.firstName, 100);
  if (!firstName.ok) return firstName;
  const middleName = optionalText('middleName', form.middleName, 100);
  if (!middleName.ok) return middleName;
  const lastName = requiredText('lastName', form.lastName, 100);
  if (!lastName.ok) return lastName;
  const email = parseEmail('email', form.email);
  if (!email.ok) return email;
  if (form.emailConfirm.trim().toLowerCase() !== form.email.trim().toLowerCase()) {
    return invalid('emailConfirm', 'not_allowed');
  }
  const cellPhone = phone('cellPhone', form.cellPhone, false);
  if (!cellPhone.ok) return cellPhone;
  const workPhone = phone('workPhone', form.workPhone, false);
  if (!workPhone.ok) return workPhone;
  return ok({
    firstName: firstName.value,
    middleName: middleName.value,
    lastName: lastName.value,
    email: email.value,
    cellPhone: cellPhone.value,
    workPhone: workPhone.value,
  });
}

const isBlank = (form: GuardianForm): boolean =>
  [
    form.firstName,
    form.middleName,
    form.lastName,
    form.email,
    form.emailConfirm,
    form.cellPhone,
    form.workPhone,
  ].every((value) => value.trim() === '');

function address(form: ApplicationForm['address']): Result<HomeAddress, ValidationError> {
  const street = requiredText('street', form.street);
  if (!street.ok) return street;
  const city = requiredText('city', form.city, 100);
  if (!city.ok) return city;
  const region = requiredText('region', form.region, 100);
  if (!region.ok) return region;
  const postalCode = requiredText('postalCode', form.postalCode, 20);
  if (!postalCode.ok) return postalCode;
  const country = requiredText('country', form.country, 100);
  if (!country.ok) return country;
  const homePhone = phone('homePhone', form.homePhone, true);
  if (!homePhone.ok) return homePhone;
  return ok({
    street: street.value,
    city: city.value,
    region: region.value,
    postalCode: postalCode.value,
    country: country.value,
    homePhone: homePhone.value ?? '',
  });
}

/** The oldest a child applying can be: a school's students are minors (and a few older). */
const oldestApplicantYears = 25;

function applicant(
  form: ApplicationForm['students'][number],
  settings: AdmissionSettings,
  today: LocalDate,
): Result<Applicant, ValidationError> {
  const firstName = requiredText('firstName', form.firstName, 100);
  if (!firstName.ok) return firstName;
  const middleName = optionalText('middleName', form.middleName, 100);
  if (!middleName.ok) return middleName;
  const lastName = requiredText('lastName', form.lastName, 100);
  if (!lastName.ok) return lastName;
  const birthdate = parseLocalDate('birthdate', form.birthdate);
  if (!birthdate.ok) return birthdate;
  if (birthdate.value > today || birthdate.value < addDays(today, -oldestApplicantYears * 366)) {
    return invalid('birthdate', 'out_of_range');
  }
  const gender = form.gender === '' ? 'unspecified' : form.gender;
  if (!isOneOf(applicantGenders, gender)) return invalid('gender', 'invalid_format');
  if (!isOneOf(settings.grades, form.grade)) return invalid('grade', 'not_allowed');
  if (!settings.schoolYears.includes(form.schoolYear)) return invalid('schoolYear', 'not_allowed');
  const currentSchool = optionalText('currentSchool', form.currentSchool);
  if (!currentSchool.ok) return currentSchool;
  const interests = optionalText('interests', form.interests, 500);
  if (!interests.ok) return interests;
  return ok({
    firstName: firstName.value,
    middleName: middleName.value,
    lastName: lastName.value,
    birthdate: birthdate.value,
    gender,
    grade: form.grade,
    schoolYear: form.schoolYear,
    currentSchool: currentSchool.value,
    interests: interests.value,
  });
}

/** A family's application to a school taking them, checked field by field. */
export function createApplication(input: {
  readonly id: ApplicationId;
  readonly settings: AdmissionSettings;
  readonly form: ApplicationForm;
  readonly language: string;
  readonly submittedAt: Date;
}): Result<Application, ValidationError> {
  const { form, settings } = input;
  if (!settings.enabled) return invalid('school', 'not_allowed');
  const first = within('guardian1', guardian(form.guardian1));
  if (!first.ok) return first;
  const second = isBlank(form.guardian2) ? ok(null) : within('guardian2', guardian(form.guardian2));
  if (!second.ok) return second;
  const home = within('address', address(form.address));
  if (!home.ok) return home;
  if (form.students.length === 0) return invalid('students', 'required');
  if (form.students.length > maxApplicants) return invalid('students', 'too_long');
  const today = input.submittedAt.toISOString().slice(0, 10) as LocalDate;
  const students: Applicant[] = [];
  for (const [index, student] of form.students.entries()) {
    const made = within(`students.${String(index)}`, applicant(student, settings, today));
    if (!made.ok) return made;
    students.push(made.value);
  }
  const heardFrom = form.heardFrom === '' ? null : form.heardFrom;
  if (heardFrom !== null && !isOneOf(heardFromOptions, heardFrom)) {
    return invalid('heardFrom', 'invalid_format');
  }
  const heardDetails = optionalText('heardDetails', form.heardDetails);
  if (!heardDetails.ok) return heardDetails;
  const notes = optionalText('notes', form.notes, maxApplicationNoteLength);
  if (!notes.ok) return notes;
  if (!form.consent) return invalid('consent', 'required');
  return ok({
    id: input.id,
    schoolId: settings.schoolId,
    status: 'new',
    guardians: second.value === null ? [first.value] : [first.value, second.value],
    address: home.value,
    students,
    heardFrom,
    heardDetails: heardDetails.value,
    notes: notes.value,
    language: isLanguage(input.language) ? input.language : 'en',
    submittedAt: input.submittedAt,
    decidedAt: null,
    staffNotes: null,
    enrolledAt: null,
  });
}

/** Moves an application along; accepting or declining records when. */
export function changeApplicationStatus(
  application: Application,
  status: string,
  staffNotes: string,
  at: Date,
): Result<Application, ValidationError> {
  if (!isOneOf(applicationStatuses, status)) return invalid('status', 'invalid_format');
  // Its children are on rosters now: it stays accepted.
  if (application.enrolledAt !== null && status !== 'accepted')
    return invalid('status', 'not_allowed');
  const notes = optionalText('staffNotes', staffNotes, maxApplicationNoteLength);
  if (!notes.ok) return notes;
  const decided = status === 'accepted' || status === 'declined';
  return ok({
    ...application,
    status,
    staffNotes: notes.value,
    decidedAt: decided ? (application.decidedAt ?? at) : null,
  });
}

/** Records that an accepted application's children were added to class rosters. */
export function markEnrolled(
  application: Application,
  at: Date,
): Result<Application, ValidationError> {
  if (application.status !== 'accepted' || application.enrolledAt !== null) {
    return invalid('status', 'not_allowed');
  }
  return ok({ ...application, enrolledAt: at });
}

const dayMs = 86_400_000;

/**
 * When an application is deleted, to keep minors' details no longer than needed: 180 days after
 * it is declined, a year after its children are enrolled. Null while it is still open.
 */
export function applicationExpiresAt(application: Application): Date | null {
  if (application.enrolledAt !== null) {
    return new Date(application.enrolledAt.getTime() + enrolledRetentionDays * dayMs);
  }
  if (application.status === 'declined' && application.decidedAt !== null) {
    return new Date(application.decidedAt.getTime() + declinedRetentionDays * dayMs);
  }
  return null;
}
