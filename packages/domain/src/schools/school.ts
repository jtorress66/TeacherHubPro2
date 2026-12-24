import { parseOptionalEmail, type Email } from '../shared/email.ts';
import { defaultPlanFormat, isPlanFormat, type PlanFormat } from '../lesson-plans/plan-format.ts';
import type { SchoolId } from '../shared/ids.ts';
import {
  defaultStandardsList,
  isStandardsListId,
  type StandardsListId,
} from '../standards/standards-list-ids.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, requiredText, type ValidationError } from '../shared/validation.ts';

export interface School {
  readonly id: SchoolId;
  readonly name: string;
  readonly address: string | null;
  readonly phone: string | null;
  readonly email: Email | null;
  /** Where the uploaded logo is kept in the file store; null when there is none. */
  readonly logoKey: string | null;
  /** How the school's weekly plans print. */
  readonly planFormat: PlanFormat;
  /** The official standards the AI forms start on. */
  readonly standardsList: StandardsListId;
  /** What the school's admins have switched on for everyone in the school. */
  readonly features: SchoolFeatures;
  /** What families must agree to first; both off unless whoever runs the school turns them on. */
  readonly consent: ConsentRules;
  /**
   * Whether the school sees the TeacherHubPro 2.0 screens. On for every school since 2026-12-22;
   * only the platform owner turns it off for a school.
   */
  readonly preview: boolean;
  /**
   * Whether students whose teacher chose spoken answers may speak instead of type. Off until whoever
   * runs the school turns it on: the browser sends the voice to its own speech service.
   */
  readonly spokenAnswers: boolean;
}

/** School-wide switches, both on unless an admin turns them off. */
export interface SchoolFeatures {
  /** AI drafting: plans, materials, grading drafts, games, paths and the prep agent. */
  readonly ai: boolean;
  /** "Students who may need help" flags and AI student insights. */
  readonly studentFlags: boolean;
}

export const defaultSchoolFeatures: SchoolFeatures = { ai: true, studentFlags: true };

/**
 * How AI use on a student's work depends on their family: not at all, only after a yes to an
 * "Use of AI tools" request (opt in), or unless the newest answer to one is no (opt out).
 */
export const aiUseRules = ['off', 'opt_in', 'opt_out'] as const;
export type AiUseRule = (typeof aiUseRules)[number];

export interface ConsentRules {
  /** Student links and live games open only after a yes to a "Use of student information" request. */
  readonly studentLinks: boolean;
  readonly aiUse: AiUseRule;
}

export const defaultConsentRules: ConsentRules = { studentLinks: false, aiUse: 'off' };

export interface SchoolInput {
  readonly id: SchoolId;
  readonly name: string;
  readonly address?: string | null;
  readonly phone?: string | null;
  readonly email?: string | null;
  readonly logoKey?: string | null;
  readonly planFormat?: string;
  readonly standardsList?: string;
  readonly features?: SchoolFeatures;
  readonly consent?: ConsentRules;
  readonly preview?: boolean;
  readonly spokenAnswers?: boolean;
}

export function createSchool(input: SchoolInput): Result<School, ValidationError> {
  const name = requiredText('name', input.name);
  if (!name.ok) return name;
  const address = optionalText('address', input.address);
  if (!address.ok) return address;
  const phone = optionalText('phone', input.phone, 40);
  if (!phone.ok) return phone;
  const email = parseOptionalEmail('email', input.email);
  if (!email.ok) return email;
  const planFormat = input.planFormat ?? defaultPlanFormat;
  if (!isPlanFormat(planFormat)) return invalid('planFormat', 'not_allowed');
  const standardsList = input.standardsList ?? defaultStandardsList;
  if (!isStandardsListId(standardsList)) return invalid('standardsList', 'not_allowed');

  return ok({
    id: input.id,
    name: name.value,
    address: address.value,
    phone: phone.value,
    email: email.value,
    logoKey: input.logoKey ?? null,
    planFormat,
    standardsList,
    features: input.features ?? defaultSchoolFeatures,
    consent: input.consent ?? defaultConsentRules,
    preview: input.preview ?? true,
    spokenAnswers: input.spokenAnswers ?? false,
  });
}

export type SchoolDetails = Omit<
  SchoolInput,
  'id' | 'logoKey' | 'features' | 'consent' | 'preview' | 'spokenAnswers'
>;

/**
 * Replaces the school's details, with the same rules as creating one. The logo and the features
 * are kept, and so are the plan format and the standards list unless given.
 */
export function updateSchoolDetails(
  school: School,
  details: SchoolDetails,
): Result<School, ValidationError> {
  return createSchool({
    planFormat: school.planFormat,
    standardsList: school.standardsList,
    ...details,
    id: school.id,
    logoKey: school.logoKey,
    features: school.features,
    consent: school.consent,
    preview: school.preview,
    spokenAnswers: school.spokenAnswers,
  });
}

export const setSchoolLogo = (school: School, logoKey: string | null): School => ({
  ...school,
  logoKey,
});

/** Turns the 2.0 preview on or off for the school. */
export const setSchoolPreview = (school: School, preview: boolean): School => ({
  ...school,
  preview,
});

/** Lets students with the spoken-answers support speak their answers, or stops it. */
export const setSpokenAnswers = (school: School, spokenAnswers: boolean): School => ({
  ...school,
  spokenAnswers,
});

export const setConsentRules = (school: School, consent: ConsentRules): School => ({
  ...school,
  consent,
});
