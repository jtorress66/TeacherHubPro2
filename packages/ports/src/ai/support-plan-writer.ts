import type {
  Language,
  MaterialSupportArea,
  Result,
  StandardInfo,
  SupportLevel,
  SupportPlanDraft,
} from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

/**
 * One skill group on one standard, described without anyone in it: how many students, their
 * score range, and the teacher's text of the questions the group missed most. Never a name,
 * an ID, an answer or a single student's score.
 */
export interface SupportPlanRequest {
  readonly standard: Pick<StandardInfo, 'code' | 'description'>;
  readonly level: SupportLevel;
  readonly students: number;
  /** Lowest and highest whole percent in the group; null when nobody has one yet. */
  readonly range: { readonly low: number; readonly high: number } | null;
  readonly subject: string | null;
  readonly grade: string | null;
  readonly language: Language;
  /** The prompts of the questions the group lost most points on, most first. */
  readonly missedQuestions: readonly string[];
  /** The areas someone in the group already has supports in: never which supports, or who. */
  readonly supportAreas: readonly MaterialSupportArea[];
}

/** Drafts a support plan for one group, which the teacher edits and approves. */
export interface SupportPlanWriter {
  write(request: SupportPlanRequest): Promise<Result<SupportPlanDraft, DraftError>>;
}
