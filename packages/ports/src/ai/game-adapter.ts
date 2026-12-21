import type {
  AdaptableGameText,
  AdaptedGameText,
  Language,
  MaterialSupportArea,
  Result,
} from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

/** A game's wording and the areas of need to write for: no answers, students or class. */
export interface GameAdaptationRequest {
  readonly title: string;
  readonly areas: readonly MaterialSupportArea[];
  /** The language the teacher works in; the version keeps the game's own language. */
  readonly language: Language;
  readonly text: AdaptableGameText;
}

/**
 * Rewrites a game's wording for areas of need, as a draft the teacher checks: the same items,
 * choices in the same order, so every answer stays in its place; never a condition named.
 */
export interface GameAdapter {
  adapt(request: GameAdaptationRequest): Promise<Result<AdaptedGameText, DraftError>>;
}
