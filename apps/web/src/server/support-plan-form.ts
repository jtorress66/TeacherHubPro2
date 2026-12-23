import {
  maxSupportActivities,
  suggestableSupports,
  type StudentSupport,
  type SupportActivity,
  type SupportPlanEdits,
} from '@thp/domain';
import type { SubmittedValues } from './form-values.ts';

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value : '';
};

const texts = (data: FormData, key: string): string[] =>
  data.getAll(key).filter((value): value is string => typeof value === 'string');

/** The name of the checkboxes that say which students get a suggested support. */
export const supportField = (support: StudentSupport): string => `support-${support}`;

/**
 * The plan as the teacher sent it from the edit form: activity rows pair up by position, and a
 * blank minutes box reads as 0 (a blank row is dropped when the plan is checked).
 */
export function supportPlanEdits(data: FormData): SupportPlanEdits {
  const minutes = texts(data, 'activityMinutes');
  return {
    goal: text(data, 'goal'),
    strategy: text(data, 'strategy'),
    activities: texts(data, 'activityText').map((words, index) => ({
      text: words,
      minutes: Number(minutes[index] ?? ''),
    })),
    materials: texts(data, 'materials'),
    check: text(data, 'check'),
    reviewDate: text(data, 'reviewDate'),
    supports: suggestableSupports
      .map((support) => ({ support, students: texts(data, supportField(support)) }))
      .filter((row) => row.students.length > 0),
  };
}

export interface ActivityRow {
  readonly text: string;
  readonly minutes: string;
}

const listOf = (value: string | readonly string[] | undefined): readonly string[] =>
  value === undefined ? [] : typeof value === 'string' ? [value] : value;

/**
 * The edit form's activity rows: what the teacher sent when the form came back with a problem,
 * otherwise the draft's activities; blank rows fill it up to the most a plan may have.
 */
export function activityRows(
  draft: readonly SupportActivity[],
  sent?: SubmittedValues,
): ActivityRow[] {
  const rows: ActivityRow[] =
    sent === undefined
      ? draft.map((a) => ({ text: a.text, minutes: String(a.minutes) }))
      : listOf(sent.activityText).map((words, index) => ({
          text: words,
          minutes: listOf(sent.activityMinutes)[index] ?? '',
        }));
  const filled = rows.slice(0, maxSupportActivities);
  while (filled.length < maxSupportActivities) filled.push({ text: '', minutes: '' });
  return filled;
}
