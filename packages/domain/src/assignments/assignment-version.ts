import type { Assignment } from '../gradebook/assignment.ts';
import type { Question, QuestionType } from '../gradebook/question.ts';
import { err, ok, type Result } from '../shared/result.ts';
import type {
  AssignmentId,
  AssignmentVersionId,
  QuestionId,
  SchoolId,
  StudentId,
  UserId,
} from '../shared/ids.ts';
import type { MaterialSupportArea } from '../students/material-supports.ts';
import type { StudentSupport } from '../students/student-profile.ts';
import { supportArea } from '../students/student-tools.ts';

/** The longest adapted prompt, instructions or choice the app keeps. */
export const maxAdaptedTextLength = 5000;

/** One question's wording in an adapted version. Answers never change, so they are not here. */
export interface AdaptedQuestion {
  readonly id: QuestionId;
  readonly prompt: string;
  readonly instructions: string | null;
  /** Multiple choice: the choices in the same order (the right answer keeps its place). */
  readonly options: readonly string[];
}

/** The wording of an adapted version: the assignment's instructions and its questions. */
export interface AdaptedText {
  readonly instructions: string | null;
  readonly questions: readonly AdaptedQuestion[];
}

/** What the AI is given: wording only, never answers, model answers or rubrics. */
export interface AdaptableQuestion extends AdaptedQuestion {
  readonly type: QuestionType;
}

export interface AdaptableText {
  readonly instructions: string | null;
  readonly questions: readonly AdaptableQuestion[];
}

/**
 * A version of an assignment the teacher approved for some students, written for areas of need.
 * Same questions, answers, points and standards: only the wording (and its built-in help) differs.
 * A student sees it without any label; it stops applying once the original's wording changes.
 */
export interface AssignmentVersion {
  readonly id: AssignmentVersionId;
  readonly schoolId: SchoolId;
  readonly assignmentId: AssignmentId;
  readonly areas: readonly MaterialSupportArea[];
  readonly text: AdaptedText;
  readonly studentIds: readonly StudentId[];
  /** The original's wording when the version was drafted (see sourceKeyOf). */
  readonly sourceKey: string;
  readonly approvedBy: UserId;
  readonly approvedAt: Date;
}

export type AdaptationProblem =
  'questions_changed' | 'choices_changed' | 'blank_text' | 'too_long' | 'names_a_condition';

/**
 * Matching questions stay as they are: rewording their pairs could break the answer key.
 * Every other question's wording may be adapted.
 */
const adaptable = (question: Question): boolean => question.type !== 'matching';

const choicesOf = (question: Question): readonly string[] =>
  question.type === 'multiple_choice' ? question.options : [];

export function adaptableText(assignment: Assignment): AdaptableText {
  return {
    instructions: assignment.instructions,
    questions: assignment.questions.filter(adaptable).map((question) => ({
      id: question.id,
      type: question.type,
      prompt: question.prompt,
      instructions: question.instructions,
      options: choicesOf(question),
    })),
  };
}

/**
 * Condition names and labels, in the app's seven languages. An adapted version must never name or
 * hint at one (unless the original already does, as a lesson about one might).
 */
const conditionWords =
  /dyslexi|dislexi|dislessi|legasthen|dyscalcul|discalcul|dyskalkul|dysgraph|disgraf|dyspraxi|adhd|adhs|tdah|autis|asperger|learning disabilit|disabilit|discapacidad|deficiência|behinderung|lernstörung|handicap|阅读障碍|读写障碍|计算障碍|书写障碍|学习障碍|多动症|注意力缺陷|自闭症|孤独症|残疾/iu;

export const namesACondition = (text: string): boolean => conditionWords.test(text);

const allText = (text: AdaptedText | AdaptableText): string =>
  [
    text.instructions ?? '',
    ...text.questions.flatMap((q) => [q.prompt, q.instructions ?? '', ...q.options]),
  ].join('\n');

const blank = (value: string) => value.trim() === '';
const tooLong = (value: string) => value.length > maxAdaptedTextLength;

/**
 * An adapted version as the app may keep it: the same adaptable questions in the same order, the
 * same number of choices, no blank or overlong text, and no condition named.
 */
export const checkAdaptation = (
  assignment: Assignment,
  text: AdaptedText,
): Result<AdaptedText, AdaptationProblem> => checkAdaptedText(adaptableText(assignment), text);

/** The same check against the wording the AI was given. */
export function checkAdaptedText(
  original: AdaptableText,
  text: AdaptedText,
): Result<AdaptedText, AdaptationProblem> {
  const ids = original.questions.map((q) => q.id);
  if (
    text.questions.length !== ids.length ||
    text.questions.some((question, i) => question.id !== ids[i])
  ) {
    return err('questions_changed');
  }
  if (
    text.questions.some(
      (question, i) => question.options.length !== original.questions[i]?.options.length,
    )
  ) {
    return err('choices_changed');
  }
  const required = text.questions.flatMap((q) => [q.prompt, ...q.options]);
  if (required.some(blank)) return err('blank_text');
  if (
    [...required, text.instructions ?? '', ...text.questions.map((q) => q.instructions ?? '')].some(
      tooLong,
    )
  ) {
    return err('too_long');
  }
  if (namesACondition(allText(text)) && !namesACondition(allText(original))) {
    return err('names_a_condition');
  }
  return ok(text);
}

/** The assignment as a student with this version sees it: its wording, the original's answers. */
export function adaptedAssignment(assignment: Assignment, text: AdaptedText): Assignment {
  const byId = new Map(text.questions.map((q) => [q.id, q]));
  return {
    ...assignment,
    instructions: text.instructions,
    questions: assignment.questions.map((question): Question => {
      const adapted = byId.get(question.id);
      if (adapted === undefined || !adaptable(question)) return question;
      const worded = { ...question, prompt: adapted.prompt, instructions: adapted.instructions };
      return question.type === 'multiple_choice'
        ? ({ ...worded, options: adapted.options } as Question)
        : worded;
    }),
  };
}

/** A short fingerprint of the original's wording (FNV-1a, twice): changes when any wording does. */
export function sourceKeyOf(assignment: Assignment): string {
  const wording = JSON.stringify([
    assignment.instructions,
    assignment.questions.map((q) => [q.id, q.type, q.prompt, q.instructions, choicesOf(q)]),
  ]);
  const hash = (seed: number) => {
    let h = seed;
    for (let i = 0; i < wording.length; i += 1) {
      h ^= wording.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  };
  return `${hash(0x811c9dc5)}${hash(0x01234567)}`;
}

/** The version a student gets: one that lists them and still matches the original's wording. */
export function versionFor(
  assignment: Assignment,
  versions: readonly AssignmentVersion[],
  studentId: StudentId,
): AssignmentVersion | null {
  const key = sourceKeyOf(assignment);
  return versions.find((v) => v.sourceKey === key && v.studentIds.includes(studentId)) ?? null;
}

/** A version without these students (they moved to another version of the assignment). */
export const withoutStudents = (
  version: AssignmentVersion,
  studentIds: readonly string[],
): AssignmentVersion => ({
  ...version,
  studentIds: version.studentIds.filter((id) => !studentIds.includes(id)),
});

/** Students whose supports fall in the chosen areas, for the teacher to confirm or change. */
export function suggestedStudents(
  areas: readonly MaterialSupportArea[],
  profiles: readonly {
    readonly studentId: StudentId;
    readonly supports: readonly StudentSupport[];
  }[],
): StudentId[] {
  return profiles
    .filter((profile) =>
      profile.supports.some((support) =>
        (areas as readonly string[]).includes(supportArea[support]),
      ),
    )
    .map((profile) => profile.studentId);
}
