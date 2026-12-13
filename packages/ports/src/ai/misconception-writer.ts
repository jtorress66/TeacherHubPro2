import type { AnonymousSlide, Language, MisconceptionSummary, Result } from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

/** A finished lesson's activity slides and anonymous answers, in the lesson's language. */
export interface MisconceptionRequest {
  readonly language: Language;
  readonly title: string;
  readonly studentCount: number;
  readonly slides: readonly AnonymousSlide[];
}

/**
 * Drafts what a class seems to have misunderstood in a live lesson, with evidence and an idea to
 * reteach it, for the teacher alone. It never grades and never sees a student's name.
 */
export interface MisconceptionWriter {
  summarize(request: MisconceptionRequest): Promise<Result<MisconceptionSummary, DraftError>>;
}
