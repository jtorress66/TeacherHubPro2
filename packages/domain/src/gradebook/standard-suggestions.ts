import type { QuestionId } from '../shared/ids.ts';
import type { Assignment } from './assignment.ts';
import type { Question, QuestionType } from './question.ts';

/** The AI's suggestion for one question: codes from its assignment, a draft the teacher checks. */
export interface QuestionSuggestion {
  readonly questionId: QuestionId;
  readonly codes: readonly string[];
}

/** A question as the AI reads it to suggest standards: no answer, model answer or rubric. */
export interface QuestionForStandards {
  readonly id: QuestionId;
  readonly type: QuestionType;
  readonly prompt: string;
  readonly options: readonly string[];
}

export const questionForStandards = (question: Question): QuestionForStandards => ({
  id: question.id,
  type: question.type,
  prompt: question.prompt,
  options: question.type === 'multiple_choice' ? question.options : [],
});

/**
 * Suggestions as they still apply: questions the assignment still has, codes it still tests.
 * The teacher may change the assignment while the AI works.
 */
export function currentSuggestions(
  assignment: Assignment,
  suggestions: readonly QuestionSuggestion[],
): QuestionSuggestion[] {
  const ids = new Set<string>(assignment.questions.map((question) => question.id));
  const codes = new Set(assignment.standards);
  return suggestions
    .filter((suggestion) => ids.has(suggestion.questionId))
    .map((suggestion) => ({
      questionId: suggestion.questionId,
      codes: suggestion.codes.filter((code) => codes.has(code)),
    }));
}
