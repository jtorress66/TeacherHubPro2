import type { FamilyCardContent, Language, Result, StandardInfo } from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

/**
 * One standard of a class, to explain to families: the standard, the class's subject and grade,
 * and the language to write in. Nothing about any student.
 */
export interface FamilyCardRequest {
  readonly standard: Pick<StandardInfo, 'code' | 'description'>;
  readonly subject: string | null;
  readonly grade: string | null;
  readonly language: Language;
}

/** Drafts a family card for one standard, which the teacher edits and shares. */
export interface FamilyCardWriter {
  write(request: FamilyCardRequest): Promise<Result<FamilyCardContent, DraftError>>;
}
