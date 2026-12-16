import type { QuestionForStandards, QuestionSuggestion, Result, StandardInfo } from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

/** An assignment's questions and the standards it tests: no student work, no names. */
export interface StandardsRequest {
  readonly title: string;
  readonly standards: readonly Pick<StandardInfo, 'code' | 'description'>[];
  readonly questions: readonly QuestionForStandards[];
}

/**
 * Suggests which of an assignment's own standards each question tests, as a draft the teacher
 * checks before anything is saved. It never adds a code the assignment does not have.
 */
export interface StandardsSuggester {
  suggest(request: StandardsRequest): Promise<Result<readonly QuestionSuggestion[], DraftError>>;
}
