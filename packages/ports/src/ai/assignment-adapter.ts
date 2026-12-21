import type {
  AdaptableText,
  AdaptedText,
  Language,
  MaterialSupportArea,
  Result,
} from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

/** An assignment's wording and the areas of need to write for: no answers, students or class. */
export interface AdaptationRequest {
  readonly title: string;
  readonly areas: readonly MaterialSupportArea[];
  /** The language the teacher works in; the version keeps the original's own language. */
  readonly language: Language;
  readonly text: AdaptableText;
}

/**
 * Rewrites an assignment's wording for areas of need, as a draft the teacher checks: same
 * questions, choices in the same order, same standard; never a condition named.
 */
export interface AssignmentAdapter {
  adapt(request: AdaptationRequest): Promise<Result<AdaptedText, DraftError>>;
}
