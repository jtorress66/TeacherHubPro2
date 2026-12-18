import type { Language, PlanOutline, Result, ReviewContent } from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

/** What the reviewer reads: the plan's teaching content (names taken out) and its class. */
export interface ReviewRequest {
  readonly plan: PlanOutline;
  readonly subject: string | null;
  readonly grade: string | null;
  readonly language: Language;
}

/** Reviews a lesson plan against the fixed checklist. Advice only; it never changes the plan. */
export interface MaterialReviewer {
  review(request: ReviewRequest): Promise<Result<ReviewContent, DraftError>>;
}
