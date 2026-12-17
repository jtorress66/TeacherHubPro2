import type { AssignmentId, ClassId, GradeCategoryId, SchoolId } from '../shared/ids.ts';
import { parseLocalDate, type LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, requiredText, type ValidationError } from '../shared/validation.ts';
import { typedStandardCodes } from '../lesson-plans/plan-standards.ts';
import { maxQuestionStandards, questionStandards, type Question } from './question.ts';

/** Points for an assignment without questions (as in the original app). */
export const defaultAssignmentPoints = 100;

export interface Assignment {
  readonly id: AssignmentId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  readonly categoryId: GradeCategoryId;
  readonly title: string;
  readonly points: number;
  readonly dueDate: LocalDate | null;
  /** General instructions shown to students above the questions. */
  readonly instructions: string | null;
  readonly questions: readonly Question[];
  /** The standards it tests, as the teacher chose them (Common Core, Puerto Rico or typed). */
  readonly standards: readonly string[];
}

export const maxAssignmentInstructionsLength = 5000;
export const maxAssignmentStandards = 12;

export interface AssignmentInput {
  readonly id: AssignmentId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  readonly categoryId: GradeCategoryId;
  readonly title: string;
  readonly points?: number;
  readonly dueDate?: string | null;
  readonly instructions?: string | null;
  readonly questions?: readonly Question[];
  readonly standards?: readonly string[];
}

export function createAssignment(input: AssignmentInput): Result<Assignment, ValidationError> {
  const title = requiredText('title', input.title);
  if (!title.ok) return title;
  const points = input.points ?? defaultAssignmentPoints;
  if (!(points > 0) || !Number.isFinite(points)) return invalid('points', 'out_of_range');
  let dueDate: LocalDate | null = null;
  if (input.dueDate != null) {
    const parsed = parseLocalDate('dueDate', input.dueDate);
    if (!parsed.ok) return parsed;
    dueDate = parsed.value;
  }
  const instructions = optionalText(
    'instructions',
    input.instructions,
    maxAssignmentInstructionsLength,
  );
  if (!instructions.ok) return instructions;
  const questions = (input.questions ?? []).map((question) => ({
    ...question,
    standards: questionStandards(question),
  }));
  if (new Set(questions.map((question) => question.id)).size !== questions.length) {
    return invalid('questions', 'duplicate');
  }
  // A code typed on a question is one the assignment tests too.
  const standards = typedStandardCodes(
    'standards',
    [...(input.standards ?? []), ...questions.flatMap((question) => question.standards)],
    maxAssignmentStandards,
  );
  if (!standards.ok) return standards;

  return ok({
    id: input.id,
    schoolId: input.schoolId,
    classId: input.classId,
    categoryId: input.categoryId,
    title: title.value,
    points,
    dueDate,
    instructions: instructions.value,
    questions,
    standards: standards.value,
  });
}

export type AssignmentDetails = Pick<
  AssignmentInput,
  'title' | 'categoryId' | 'points' | 'dueDate'
>;

/** Replaces the editable fields with the same rules as creating; questions are kept. */
export function updateAssignment(
  assignment: Assignment,
  details: AssignmentDetails,
): Result<Assignment, ValidationError> {
  return createAssignment({
    id: assignment.id,
    schoolId: assignment.schoolId,
    classId: assignment.classId,
    questions: assignment.questions,
    instructions: assignment.instructions,
    standards: assignment.standards,
    ...details,
  });
}

const rebuild = (assignment: Assignment, changes: Partial<AssignmentInput>) =>
  createAssignment({ ...assignment, ...changes });

/** The question builder saves the whole list at once; ids must stay unique. */
export const replaceQuestions = (
  assignment: Assignment,
  questions: readonly Question[],
): Result<Assignment, ValidationError> => rebuild(assignment, { questions });

export const setInstructions = (
  assignment: Assignment,
  instructions: string | null,
): Result<Assignment, ValidationError> => rebuild(assignment, { instructions });

/**
 * The standards the assignment tests; an empty list clears them. A code removed here is removed
 * from the questions that tested it too.
 */
export function setAssignmentStandards(
  assignment: Assignment,
  standards: readonly string[],
): Result<Assignment, ValidationError> {
  const chosen = typedStandardCodes('standards', standards, maxAssignmentStandards);
  if (!chosen.ok) return chosen;
  const kept = new Set(chosen.value);
  const questions = assignment.questions.map((question) => ({
    ...question,
    standards: questionStandards(question).filter((code) => kept.has(code)),
  }));
  return rebuild(assignment, { standards: chosen.value, questions });
}

/**
 * Sets the standards of the questions named (by question id), keeping the others. A typed code
 * becomes one the assignment tests too. Tags change no answer or score, so they may change after
 * students have handed in their work.
 */
export function tagQuestions(
  assignment: Assignment,
  tags: Readonly<Record<string, readonly string[]>>,
): Result<Assignment, ValidationError> {
  const ids = new Set(assignment.questions.map((question) => question.id));
  if (Object.keys(tags).some((id) => !ids.has(id as Question['id']))) {
    return invalid('questions', 'not_allowed');
  }
  const questions: Question[] = [];
  for (const [index, question] of assignment.questions.entries()) {
    const codes = tags[question.id];
    if (codes === undefined) {
      questions.push(question);
      continue;
    }
    const checked = typedStandardCodes(
      `questions.${String(index)}.standards`,
      codes,
      maxQuestionStandards,
    );
    if (!checked.ok) return checked;
    questions.push({ ...question, standards: checked.value });
  }
  return rebuild(assignment, { questions });
}

/** The maximum score: the sum of question points, or `points` when there are no questions. */
export function maxPoints(assignment: {
  readonly points: number;
  readonly questions: readonly Pick<Question, 'points'>[];
}): number {
  if (assignment.questions.length === 0) return assignment.points;
  return assignment.questions.reduce((sum, question) => sum + question.points, 0);
}
