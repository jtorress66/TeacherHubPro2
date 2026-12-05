import type { BriefAction, BriefSeoSource, Language, Result } from '@thp/domain';
import type { BusinessSnapshot } from '../business/business.ts';
import type { DraftError } from './lesson-plan-drafter.ts';

export interface BriefRequest {
  readonly language: Language;
  readonly snapshot: BusinessSnapshot;
  /** Each search engine's numbers collected today; empty when there are none. */
  readonly seo: readonly BriefSeoSource[];
}

export interface BriefDraft {
  readonly summary: string;
  readonly actions: readonly BriefAction[];
}

/** Writes the owner's morning brief from the platform's numbers: a summary and suggested actions. */
export interface BriefWriter {
  write(request: BriefRequest): Promise<Result<BriefDraft, DraftError>>;
}
