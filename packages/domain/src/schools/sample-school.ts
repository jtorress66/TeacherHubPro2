import type { AiUse } from '../billing/subscription.ts';
import type { SchoolId } from '../shared/ids.ts';

/**
 * A made-up school a visitor tries the app in, without signing up. It has a made-up class, a few
 * real AI tries, sends no email, and is erased with everything in it once it ends.
 */
export interface SampleSchool {
  readonly schoolId: SchoolId;
  readonly startedAt: Date;
  readonly endsAt: Date;
  readonly aiTriesUsed: number;
}

export const sampleSchoolHours = 24;

/** Real AI drafts a sample school may start; each draft, grading or game costs one. */
export const sampleAiTries = 5;

/** A prep week drafts a plan, slides, worksheets, a quiz and an email, so it costs more. */
export const prepWeekAiTries = 3;

/** What one AI use costs out of a sample school's tries. */
export const sampleTriesFor = (use: AiUse): number => (use === 'prep_week' ? prepWeekAiTries : 1);

const hourMs = 60 * 60 * 1000;

export const startSampleSchool = (input: {
  readonly schoolId: SchoolId;
  readonly now: Date;
}): SampleSchool => ({
  schoolId: input.schoolId,
  startedAt: input.now,
  endsAt: new Date(input.now.getTime() + sampleSchoolHours * hourMs),
  aiTriesUsed: 0,
});

export const isSampleOver = (sample: SampleSchool, now: Date): boolean =>
  now.getTime() >= sample.endsAt.getTime();

export const sampleAiTriesLeft = (sample: SampleSchool): number =>
  Math.max(0, sampleAiTries - sample.aiTriesUsed);

/** `.invalid` is reserved (RFC 2606): mail to it can never be delivered. */
const undeliverableDomain = 'sample.invalid';

export const sampleTeacherEmail = (token: string): string =>
  `teacher-${token.toLowerCase()}@${undeliverableDomain}`;

export const isUndeliverableEmail = (email: string): boolean => /\.invalid$/iu.test(email.trim());

/** Whole hours until the sample school ends, rounded up; 0 once it has ended. */
export const sampleHoursLeft = (sample: SampleSchool, now: Date): number =>
  Math.max(0, Math.ceil((sample.endsAt.getTime() - now.getTime()) / hourMs));
