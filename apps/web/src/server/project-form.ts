import { projectLimits, type GradeCategoryId, type ProjectContent } from '@thp/domain';
import { supportsField } from './support-areas.ts';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

/** A number field; blank is not a number, which the rules refuse. */
const numberOf = (data: FormData, key: string): number =>
  text(data, key).trim() === '' ? NaN : Number(text(data, key));

const lines = (value: string): string[] =>
  value
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line !== '');

/** The ticked standards and the typed codes, the angle and the days asked for. */
export const projectRequestForm = (data: FormData) => ({
  standards: [
    ...data.getAll('standards').filter((value): value is string => typeof value === 'string'),
    ...text(data, 'typed')
      .split(',')
      .map((code) => code.trim())
      .filter((code) => code !== ''),
  ],
  angle: text(data, 'angle'),
  days: numberOf(data, 'days'),
  ...supportsField(data),
});

/**
 * The project as the teacher edited it: each day's steps and the materials one per line, every
 * part slot and every rubric row (the rules drop the blank ones).
 */
export function projectContentForm(data: FormData): ProjectContent {
  const dayCount = Math.min(numberOf(data, 'dayCount') || 0, projectLimits.days.max);
  return {
    title: text(data, 'title'),
    scenario: text(data, 'scenario'),
    days: Array.from({ length: dayCount }, (_, day) => lines(text(data, `day-${String(day)}`))),
    materials: lines(text(data, 'materials')),
    deliverables: Array.from({ length: projectLimits.deliverables.max }, (_, part) =>
      text(data, `deliverable-${String(part)}`),
    ),
    criteria: Array.from({ length: projectLimits.criteria.max }, (_, row) => ({
      name: text(data, `criterion-${String(row)}-name`),
      descriptors: Array.from({ length: projectLimits.levels }, (_, level) =>
        text(data, `criterion-${String(row)}-level-${String(level)}`),
      ),
    })),
  };
}

/** The grade category, points, due date and whether to keep the rubric in My rubrics. */
export const assignForm = (data: FormData) => ({
  categoryId: text(data, 'categoryId') as GradeCategoryId,
  points: numberOf(data, 'points'),
  dueDate: text(data, 'dueDate') === '' ? null : text(data, 'dueDate'),
  saveRubric: data.get('saveRubric') === 'on',
});
