import { ok, type Result } from '../shared/result.ts';
import { invalid, type ValidationError } from '../shared/validation.ts';
import type { StudentSupport } from './student-profile.ts';
import { supportArea, type SupportArea } from './student-tools.ts';

/**
 * The areas of need a teacher can ask AI-made material to support (lesson plans, worksheets,
 * quizzes, presentations, rubrics). Classroom arrangements (seating, small groups) are left out:
 * material cannot change them. These are needs, never conditions, and carry no student data.
 */
export const materialSupportAreas = [
  'reading',
  'writing',
  'math',
  'attention',
  'language',
  'memory',
] as const satisfies readonly SupportArea[];
export type MaterialSupportArea = (typeof materialSupportAreas)[number];

const isArea = (value: string): value is MaterialSupportArea =>
  (materialSupportAreas as readonly string[]).includes(value);

/** The chosen areas in the catalogue's order, without repeats; an unknown value is refused. */
export function parseMaterialSupports(
  field: string,
  values: readonly string[] | undefined,
): Result<readonly MaterialSupportArea[], ValidationError> {
  const chosen = values ?? [];
  if (!chosen.every(isArea)) return invalid(field, 'not_allowed');
  return ok(materialSupportAreas.filter((area) => chosen.includes(area)));
}

/**
 * The areas a student's own supports fall in, in the catalogue's order, for AI work made for that
 * student (a learning path, the study helper). Only the areas leave the app, never the supports.
 */
export function materialAreasOf(supports: readonly StudentSupport[]): MaterialSupportArea[] {
  const areas = new Set<string>(supports.map((support) => supportArea[support]));
  return materialSupportAreas.filter((area) => areas.has(area));
}
