import type { Guardian } from '../admissions/admissions.ts';
import { parseOptionalEmail, type Email } from '../shared/email.ts';
import type { SchoolId, StudentId } from '../shared/ids.ts';
import { parsePhone } from '../shared/phone.ts';
import { err, ok, type Result } from '../shared/result.ts';
import { invalid, requiredText, type ValidationError } from '../shared/validation.ts';

export const maxGuardianContacts = 2;
export const maxEmergencyContacts = 3;

export const contactRelationships = [
  'mother',
  'father',
  'guardian',
  'grandparent',
  'relative',
  'other',
] as const;
export type ContactRelationship = (typeof contactRelationships)[number];

/** A parent or guardian of the child: how to reach them, and whether they may pick the child up. */
export interface GuardianContact {
  readonly name: string;
  readonly relationship: ContactRelationship;
  readonly email: Email | null;
  readonly cellPhone: string | null;
  readonly workPhone: string | null;
  readonly canPickUp: boolean;
}

/** Someone to call when no guardian answers. */
export interface EmergencyContact {
  readonly name: string;
  readonly relationship: ContactRelationship;
  readonly phone: string;
}

/**
 * A child's guardians and emergency contacts, kept with their class record. Nothing medical,
 * no address and no ID numbers: only what the school needs to reach someone.
 */
export interface StudentContacts {
  readonly schoolId: SchoolId;
  readonly studentId: StudentId;
  readonly guardians: readonly GuardianContact[];
  readonly emergency: readonly EmergencyContact[];
  readonly updatedAt: Date;
}

export interface GuardianContactForm {
  readonly name: string;
  readonly relationship: string;
  readonly email: string;
  readonly cellPhone: string;
  readonly workPhone: string;
  readonly canPickUp: boolean;
}

export interface EmergencyContactForm {
  readonly name: string;
  readonly relationship: string;
  readonly phone: string;
}

export interface ContactsForm {
  readonly guardians: readonly GuardianContactForm[];
  readonly emergency: readonly EmergencyContactForm[];
}

const within = <T>(
  prefix: string,
  result: Result<T, ValidationError>,
): Result<T, ValidationError> =>
  result.ok ? result : err({ ...result.error, field: `${prefix}.${result.error.field}` });

function relationship(value: string): Result<ContactRelationship, ValidationError> {
  const found = contactRelationships.find((r) => r === value);
  return found === undefined ? invalid('relationship', 'invalid_format') : ok(found);
}

function guardianContact(form: GuardianContactForm): Result<GuardianContact, ValidationError> {
  const name = requiredText('name', form.name, 150);
  if (!name.ok) return name;
  const kind = relationship(form.relationship);
  if (!kind.ok) return kind;
  const email = parseOptionalEmail('email', form.email);
  if (!email.ok) return email;
  const cellPhone = parsePhone('cellPhone', form.cellPhone, false);
  if (!cellPhone.ok) return cellPhone;
  const workPhone = parsePhone('workPhone', form.workPhone, false);
  if (!workPhone.ok) return workPhone;
  if (email.value === null && cellPhone.value === null && workPhone.value === null) {
    return invalid('cellPhone', 'required');
  }
  return ok({
    name: name.value,
    relationship: kind.value,
    email: email.value,
    cellPhone: cellPhone.value,
    workPhone: workPhone.value,
    canPickUp: form.canPickUp,
  });
}

function emergencyContact(form: EmergencyContactForm): Result<EmergencyContact, ValidationError> {
  const name = requiredText('name', form.name, 150);
  if (!name.ok) return name;
  const kind = relationship(form.relationship);
  if (!kind.ok) return kind;
  const phone = parsePhone('phone', form.phone, true);
  if (!phone.ok) return phone;
  return ok({ name: name.value, relationship: kind.value, phone: phone.value ?? '' });
}

const isBlankGuardian = (form: GuardianContactForm): boolean =>
  [form.name, form.email, form.cellPhone, form.workPhone].every((v) => v.trim() === '');
const isBlankEmergency = (form: EmergencyContactForm): boolean =>
  [form.name, form.phone].every((v) => v.trim() === '');

/** Checks every row (blank rows are skipped); a mistake names its row, like "guardians.1.email". */
function rows<F, T>(
  list: string,
  forms: readonly F[],
  isBlank: (form: F) => boolean,
  check: (form: F) => Result<T, ValidationError>,
  max: number,
): Result<readonly T[], ValidationError> {
  const made: T[] = [];
  for (const [index, form] of forms.entries()) {
    if (isBlank(form)) continue;
    const row = within(`${list}.${String(index)}`, check(form));
    if (!row.ok) return row;
    made.push(row.value);
  }
  return made.length > max ? invalid(list, 'too_long') : ok(made);
}

export function createStudentContacts(input: {
  readonly schoolId: SchoolId;
  readonly studentId: StudentId;
  readonly form: ContactsForm;
  readonly updatedAt: Date;
}): Result<StudentContacts, ValidationError> {
  const { form } = input;
  const guardians = rows(
    'guardians',
    form.guardians,
    isBlankGuardian,
    guardianContact,
    maxGuardianContacts,
  );
  if (!guardians.ok) return guardians;
  const emergency = rows(
    'emergency',
    form.emergency,
    isBlankEmergency,
    emergencyContact,
    maxEmergencyContacts,
  );
  if (!emergency.ok) return emergency;
  return ok({
    schoolId: input.schoolId,
    studentId: input.studentId,
    guardians: guardians.value,
    emergency: emergency.value,
    updatedAt: input.updatedAt,
  });
}

/**
 * The guardians an application named, as a newly enrolled child's contacts. None may pick the
 * child up until the office confirms it, since an application can't show a custody order.
 */
export function contactsFromGuardians(input: {
  readonly schoolId: SchoolId;
  readonly studentId: StudentId;
  readonly guardians: readonly Guardian[];
  readonly updatedAt: Date;
}): StudentContacts {
  return {
    schoolId: input.schoolId,
    studentId: input.studentId,
    guardians: input.guardians.slice(0, maxGuardianContacts).map((g) => ({
      name: [g.firstName, g.middleName, g.lastName].filter(Boolean).join(' '),
      relationship: 'guardian',
      email: g.email as Email,
      cellPhone: g.cellPhone,
      workPhone: g.workPhone,
      // The office confirms who may pick the child up (an application can't show a court order).
      canPickUp: false,
    })),
    emergency: [],
    updatedAt: input.updatedAt,
  };
}

/** For the office's pickup sheet: who may collect the child, and whom to call. */
export function pickupList(contacts: StudentContacts): {
  readonly pickUp: readonly string[];
  readonly emergency: readonly EmergencyContact[];
} {
  return {
    pickUp: contacts.guardians.filter((g) => g.canPickUp).map((g) => g.name),
    emergency: contacts.emergency,
  };
}

/** What a family's portal shows: enough to spot a mistake, without anyone's full number or email. */
export interface FamilyContacts {
  readonly guardians: readonly {
    readonly name: string;
    readonly relationship: ContactRelationship;
    readonly email: string | null;
    readonly cellPhone: string | null;
    readonly workPhone: string | null;
    readonly canPickUp: boolean;
  }[];
  readonly emergency: readonly {
    readonly name: string;
    readonly relationship: ContactRelationship;
    readonly phone: string;
  }[];
}

const hidden = '•••';
/** "787-555-0100" → "•••0100". */
const maskPhone = (phone: string): string => `${hidden}${phone.replace(/\D/gu, '').slice(-4)}`;
/** "maria@example.com" → "m•••@example.com". */
const maskEmail = (email: string): string => {
  const at = email.indexOf('@');
  return `${email.slice(0, 1)}${hidden}${email.slice(at)}`;
};
const masked = (phone: string | null): string | null => (phone === null ? null : maskPhone(phone));

/**
 * A child's contacts for the family portal. A portal link can reach either parent, so it shows
 * only the end of each phone and the start of each email.
 */
export function contactsForFamily(contacts: StudentContacts): FamilyContacts {
  return {
    guardians: contacts.guardians.map((g) => ({
      name: g.name,
      relationship: g.relationship,
      email: g.email === null ? null : maskEmail(g.email),
      cellPhone: masked(g.cellPhone),
      workPhone: masked(g.workPhone),
      canPickUp: g.canPickUp,
    })),
    emergency: contacts.emergency.map((e) => ({
      name: e.name,
      relationship: e.relationship,
      phone: maskPhone(e.phone),
    })),
  };
}
