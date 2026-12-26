import { typedStandardCodes } from '../lesson-plans/plan-standards.ts';
import type { ClassId } from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import type { ValidationError } from '../shared/validation.ts';
import type { Presentation } from './presentation.ts';

export const maxPresentationStandards = 20;

/**
 * Sets the standards a presentation teaches and the classes it is for, as the teacher chose them;
 * empty lists clear them. They count as planned for those classes, never as taught.
 */
export function setPresentationStandards(
  presentation: Presentation,
  chosen: { readonly standards: readonly string[]; readonly classIds: readonly ClassId[] },
  now: Date,
): Result<Presentation, ValidationError> {
  const standards = typedStandardCodes('standards', chosen.standards, maxPresentationStandards);
  if (!standards.ok) return standards;
  return ok({
    ...presentation,
    standards: standards.value,
    classIds: [...new Set(chosen.classIds)],
    updatedAt: now,
  });
}
