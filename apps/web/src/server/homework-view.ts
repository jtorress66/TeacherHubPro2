import {
  instantIn,
  invalid,
  ok,
  type HomeworkState,
  type HomeworkStatus,
  type LocalDate,
  type Result,
  type ValidationError,
} from '@thp/domain';

const field = (data: FormData, name: string): string => {
  const value = data.get(name);
  return typeof value === 'string' ? value.trim() : '';
};

/** Stands in for a date in a translated sentence, so the page can put a live time there. */
export const slot = '\u2063date\u2063';

/** The text before and after the date's place (null after when the sentence has no date). */
export function aroundSlot(text: string): readonly [string, string | null] {
  const at = text.indexOf(slot);
  return at === -1 ? [text, null] : [text.slice(0, at), text.slice(at + slot.length)];
}

/** When no time is picked, homework is due at the end of the day. */
const endOfDay = '23:59';

/**
 * The due date and time the teacher picked, read in their time zone. The use case checks it is
 * after now and within a year.
 */
export function dueAtOf(data: FormData, timeZone: string): Result<Date, ValidationError> {
  const date = /^\d{4}-\d{2}-\d{2}$/u.exec(field(data, 'dueDate'));
  const time = /^([01]\d|2[0-3]):([0-5]\d)$/u.exec(field(data, 'dueTime') || endOfDay);
  if (date === null || time === null) return invalid('dueAt', 'required');
  return ok(instantIn(date[0] as LocalDate, Number(time[1]), Number(time[2]), timeZone));
}

/** Why homework could not be set, as the game page names it. */
export type HomeworkProblem = 'dueRequired' | 'dueRange' | 'needsClass' | 'failed';

const problems: Readonly<Record<string, HomeworkProblem>> = {
  'dueAt:required': 'dueRequired',
  'dueAt:out_of_range': 'dueRange',
  'classId:required': 'needsClass',
};

export function homeworkProblem(error: {
  readonly field?: string;
  readonly code: string;
}): HomeworkProblem {
  return problems[`${error.field ?? ''}:${error.code}`] ?? 'failed';
}

export const homeworkProblems: readonly HomeworkProblem[] = [
  'dueRequired',
  'dueRange',
  'needsClass',
  'failed',
];

interface HomeworkRow {
  readonly state: Exclude<HomeworkState, 'closed'>;
  readonly status: HomeworkStatus;
}

/** What the student's page says about one homework: due, done, done late, or late. */
export type StudentHomeworkLabel = 'due' | 'done' | 'doneLate' | 'late';

const notStarted: Readonly<Record<HomeworkRow['state'], StudentHomeworkLabel>> = {
  open: 'due',
  late: 'late',
};

export function studentHomeworkLabel(row: HomeworkRow): StudentHomeworkLabel {
  const played: Readonly<Record<HomeworkStatus, StudentHomeworkLabel>> = {
    done: 'done',
    late: 'doneLate',
    not_started: notStarted[row.state],
  };
  return played[row.status];
}

/** What the family portal says: the same, with "not yet" in place of the due date. */
export type FamilyHomeworkLabel = Exclude<StudentHomeworkLabel, 'due'> | 'notYet';

export function familyHomeworkLabel(row: HomeworkRow): FamilyHomeworkLabel {
  const label = studentHomeworkLabel(row);
  return label === 'due' ? 'notYet' : label;
}
