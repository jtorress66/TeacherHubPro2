import type { ClassId, SchoolId, StudentId, StudyHelperTurnId } from '../shared/ids.ts';
import type { Language } from '../shared/language.ts';
import { localDateIn } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import {
  isWholeNumberIn,
  outOfRange,
  requiredText,
  type ValidationError,
} from '../shared/validation.ts';

/**
 * The study helper: an AI on the student link that guides a student through the class's current
 * standards. It is off until the teacher turns it on, and the teacher reads every conversation.
 */
export const studyHelperLimits = {
  /** Questions per student per day; the teacher may lower it. */
  dailyLimit: { min: 1, max: 20 },
  /** Characters in one question. */
  message: 500,
  /** Characters in one reply. */
  reply: 1200,
  /** Earlier exchanges sent to the AI as context. */
  history: 6,
  /** Off-topic questions in one conversation before the teacher's page flags it. */
  offTopicFlag: 3,
  /** Conversations are kept this long, then deleted. */
  retentionDays: 365,
} as const;

/** One class's switch, daily limit and the students it is turned off for. */
export interface StudyHelperSettings {
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  readonly enabled: boolean;
  readonly dailyLimit: number;
  readonly offStudents: readonly StudentId[];
  /** The teacher's time zone when they last saved: a "day" of questions is a day there. */
  readonly timeZone: string;
  readonly updatedAt: Date;
}

export function newHelperSettings(input: {
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  readonly timeZone: string;
  readonly now: Date;
}): StudyHelperSettings {
  return {
    schoolId: input.schoolId,
    classId: input.classId,
    enabled: false,
    dailyLimit: studyHelperLimits.dailyLimit.max,
    offStudents: [],
    timeZone: input.timeZone,
    updatedAt: input.now,
  };
}

export function updateHelperSettings(
  settings: StudyHelperSettings,
  edits: { readonly enabled: boolean; readonly dailyLimit: number },
  timeZone: string,
  now: Date,
): Result<StudyHelperSettings, ValidationError> {
  if (!isWholeNumberIn(edits.dailyLimit, studyHelperLimits.dailyLimit)) {
    return outOfRange('dailyLimit', studyHelperLimits.dailyLimit);
  }
  return ok({
    ...settings,
    enabled: edits.enabled,
    dailyLimit: edits.dailyLimit,
    timeZone,
    updatedAt: now,
  });
}

/** Turns the helper off (or back on) for one student of the class. */
export function setStudentHelper(
  settings: StudyHelperSettings,
  studentId: StudentId,
  on: boolean,
  now: Date,
): StudyHelperSettings {
  const others = settings.offStudents.filter((id) => id !== studentId);
  return { ...settings, offStudents: on ? others : [...others, studentId], updatedAt: now };
}

/** Whether a student may use the helper: on for the class and not turned off for them. */
export const helperIsOpenFor = (
  settings: StudyHelperSettings | null,
  studentId: StudentId,
): boolean => settings !== null && settings.enabled && !settings.offStudents.includes(studentId);

export type HelperTurnStatus = 'pending' | 'answered' | 'failed';
/** What the AI made of a question: help with the topic, off topic, or a wellbeing concern. */
export type HelperReplyKind = 'help' | 'off_topic' | 'concern';
export const helperReplyKinds = ['help', 'off_topic', 'concern'] as const;

/** One question from a student and the helper's reply, answered by the worker. */
export interface StudyHelperTurn {
  readonly id: StudyHelperTurnId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  readonly studentId: StudentId;
  /** The standard the student chose to study. */
  readonly standard: string;
  /** The question as the AI saw it: personal details already removed. */
  readonly message: string;
  readonly language: Language;
  readonly status: HelperTurnStatus;
  /** Null for a wellbeing concern: the student sees a fixed message instead. */
  readonly reply: string | null;
  readonly kind: HelperReplyKind | null;
  readonly createdAt: Date;
}

export function newHelperTurn(input: {
  readonly id: StudyHelperTurnId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  readonly studentId: StudentId;
  readonly standard: string;
  readonly message: string;
  readonly language: Language;
  readonly now: Date;
}): StudyHelperTurn {
  return {
    id: input.id,
    schoolId: input.schoolId,
    classId: input.classId,
    studentId: input.studentId,
    standard: input.standard,
    message: input.message,
    language: input.language,
    status: 'pending',
    reply: null,
    kind: null,
    createdAt: input.now,
  };
}

export const checkHelperMessage = (message: string): Result<string, ValidationError> =>
  requiredText('message', message, studyHelperLimits.message);

const personalDetails = [
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu,
  /\bhttps?:\/\/\S+|\bwww\.\S+/giu,
  /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\b\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b/gu,
];

/** Email addresses, links and phone numbers become "[removed]" before the AI sees a question. */
export const scrubPersonalDetails = (text: string): string =>
  personalDetails.reduce((scrubbed, pattern) => scrubbed.replace(pattern, '[removed]'), text);

/** Questions the student has left today, in the class's time zone; failed ones are not counted. */
export function questionsLeftToday(
  settings: StudyHelperSettings,
  turns: readonly StudyHelperTurn[],
  now: Date,
): number {
  const today = localDateIn(now, settings.timeZone);
  const used = turns.filter(
    (turn) => turn.status !== 'failed' && localDateIn(turn.createdAt, settings.timeZone) === today,
  ).length;
  return Math.max(0, settings.dailyLimit - used);
}

export type HelperFlag = 'concern' | 'off_topic';

/** Why a conversation needs the teacher's eyes: a wellbeing concern, or many off-topic questions. */
export function helperFlag(turns: readonly StudyHelperTurn[]): HelperFlag | null {
  if (turns.some((turn) => turn.kind === 'concern')) return 'concern';
  const offTopic = turns.filter((turn) => turn.kind === 'off_topic').length;
  return offTopic >= studyHelperLimits.offTopicFlag ? 'off_topic' : null;
}
