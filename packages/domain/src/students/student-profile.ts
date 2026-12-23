import type { SchoolId, StudentId } from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, type ValidationError } from '../shared/validation.ts';

/**
 * What helps a student learn, chosen by their teacher from a fixed list: needs, never a diagnosis
 * or a condition's name. `student-tools.ts` groups them by area and says what each one opens.
 */
export const studentSupports = [
  'extra_time',
  'read_aloud',
  'visuals',
  'small_group',
  'breaks',
  'simplified_language',
  'bilingual_glossary',
  'check_ins',
  'seating',
  'easy_font',
  'larger_text',
  'high_contrast',
  'reading_ruler',
  'slower_speech',
  'spoken_answers',
  'spelling_not_counted',
  'calculator',
  'number_line',
  'times_table',
  'one_at_a_time',
  'focus_mode',
] as const;
export type StudentSupport = (typeof studentSupports)[number];

export const maxInterests = 5;
export const maxInterestLength = 30;

/**
 * The parts of a learning profile the teacher enters: supports and optional interests. Never
 * learning styles or traits guessed by AI. One per student; `id` is the student's.
 */
export interface StudentProfile {
  readonly id: StudentId;
  readonly schoolId: SchoolId;
  readonly supports: readonly StudentSupport[];
  readonly interests: readonly string[];
  /** The supports the teacher chose to show the student's family; none until they choose. */
  readonly shared: readonly StudentSupport[];
  /** Null until the teacher first saves it. */
  readonly updatedAt: Date | null;
}

type Facts = Pick<StudentProfile, 'id' | 'schoolId'>;

export const emptyStudentProfile = (facts: Facts): StudentProfile => ({
  ...facts,
  supports: [],
  interests: [],
  shared: [],
  updatedAt: null,
});

const isSupport = (value: string): value is StudentSupport =>
  (studentSupports as readonly string[]).includes(value);

/**
 * Checks the teacher's choices: supports from the list, up to five short, distinct interests. The
 * family goes on seeing what was shared before, less anything turned off; a new support stays
 * hidden from them until the teacher shares it.
 */
export function setStudentProfile(
  facts: Facts,
  input: {
    readonly supports: readonly string[];
    readonly interests: readonly string[];
    /** What the family could see before this change. */
    readonly shared: readonly string[];
  },
  now: Date,
): Result<StudentProfile, ValidationError> {
  if (!input.supports.every(isSupport)) return invalid('supports', 'invalid_format');
  const interests: string[] = [];
  for (const raw of input.interests) {
    const interest = raw.trim();
    if (interest === '') continue;
    if (interest.length > maxInterestLength) return invalid('interests', 'too_long');
    if (!interests.some((kept) => kept.toLowerCase() === interest.toLowerCase())) {
      interests.push(interest);
    }
  }
  if (interests.length > maxInterests) return invalid('interests', 'too_large');
  const supports = studentSupports.filter((support) => input.supports.includes(support));
  return ok({
    ...facts,
    supports,
    interests,
    shared: supports.filter((support) => input.shared.includes(support)),
    updatedAt: now,
  });
}

/** Chooses which of the student's supports the family sees; an empty choice stops sharing. */
export function shareSupports(
  profile: StudentProfile,
  chosen: readonly string[],
): Result<StudentProfile, ValidationError> {
  if (!chosen.every((support) => profile.supports.some((one) => one === support))) {
    return invalid('shared', 'not_allowed');
  }
  return ok({ ...profile, shared: profile.supports.filter((one) => chosen.includes(one)) });
}

/** What the family sees: shared by the teacher, and still on. */
export const familySupports = (profile: StudentProfile): readonly StudentSupport[] =>
  profile.supports.filter((support) => profile.shared.includes(support));
