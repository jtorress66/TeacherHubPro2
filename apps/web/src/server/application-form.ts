import type { UseCaseError } from '@thp/application';
import { maxApplicants, type ApplicationForm, type GuardianForm } from '@thp/domain';
import { createTranslator, type Locale } from '@thp/i18n';
import { formErrors } from './error-messages.ts';

const text = (data: FormData, name: string): string => {
  const value = data.get(name);
  return typeof value === 'string' ? value : '';
};

const guardianFields = [
  'firstName',
  'middleName',
  'lastName',
  'email',
  'emailConfirm',
  'cellPhone',
  'workPhone',
] as const;

const guardian = (data: FormData, prefix: string): GuardianForm =>
  Object.fromEntries(
    guardianFields.map((field) => [field, text(data, `${prefix}.${field}`)]),
  ) as unknown as GuardianForm;

const studentFields = [
  'firstName',
  'middleName',
  'lastName',
  'birthdate',
  'gender',
  'grade',
  'schoolYear',
  'currentSchool',
  'interests',
] as const;

/**
 * The public application form as typed. Fields are named by their place ("guardian1.email",
 * "students.0.grade"), so an error can point back at the exact field.
 */
export function applicationFormFrom(data: FormData): ApplicationForm {
  const students: ApplicationForm['students'][number][] = [];
  for (
    let index = 0;
    index < maxApplicants && data.has(`students.${String(index)}.firstName`);
    index += 1
  ) {
    students.push(
      Object.fromEntries(
        studentFields.map((field) => [field, text(data, `students.${String(index)}.${field}`)]),
      ) as unknown as ApplicationForm['students'][number],
    );
  }
  return {
    guardian1: guardian(data, 'guardian1'),
    guardian2: guardian(data, 'guardian2'),
    address: {
      street: text(data, 'address.street'),
      city: text(data, 'address.city'),
      region: text(data, 'address.region'),
      postalCode: text(data, 'address.postalCode'),
      country: text(data, 'address.country'),
      homePhone: text(data, 'address.homePhone'),
    },
    students,
    heardFrom: text(data, 'heardFrom'),
    heardDetails: text(data, 'heardDetails'),
    notes: text(data, 'notes'),
    consent: data.get('consent') === 'on',
  };
}

/** The form's error in the family's words: a few specific to this form, the usual ones otherwise. */
export function applicationErrors(error: UseCaseError, locale: Locale): Record<string, string> {
  const t = createTranslator(locale);
  if ('code' in error && error.code === 'rate_limited') return { form: t('admissions.tooMany') };
  if ('field' in error && error.code === 'not_allowed') {
    if (error.field.endsWith('.emailConfirm'))
      return { [error.field]: t('admissions.emailMismatch') };
    if (/^students\.\d+\.(grade|schoolYear)$/u.test(error.field)) {
      return { [error.field]: t('admissions.notOffered') };
    }
  }
  return formErrors(error, locale);
}
