import { assistantSubjects, type AssistantSubject } from '../assistant/content-request.ts';
import {
  maxTypedCodeLength,
  standardDomains,
  type StandardDomain,
} from '../lesson-plans/plan-standards.ts';
import type { SchoolId, UserId } from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, requiredText, type ValidationError } from '../shared/validation.ts';
import { gradeLevels, isGradeLevel, type GradeLevel } from './common-core.ts';

export const maxOwnStandards = 5000;
export const maxOwnListName = 80;
export const maxOwnDescription = 1000;

/** One standard of a school's own list. */
export interface OwnStandard {
  readonly code: string;
  readonly description: string;
  readonly subject: AssistantSubject;
  readonly grades: readonly GradeLevel[];
  /** The plan category it goes in, when the school says. */
  readonly category: StandardDomain | null;
}

/** A school's own list of standards, private to it. A new one replaces it whole. */
export interface SchoolStandards {
  readonly schoolId: SchoolId;
  readonly name: string;
  readonly standards: readonly OwnStandard[];
  /** Who confirmed that the school may use the list, and when. */
  readonly confirmedBy: UserId;
  readonly confirmedAt: Date;
}

/** One row as typed; subject and category are already the app's own names when recognized. */
export interface StandardRowInput {
  readonly line: number;
  readonly code: string;
  readonly description: string;
  readonly subject: string;
  readonly grade: string;
  readonly category: string;
}

export const standardRowProblems = [
  'code_missing',
  'code_spaces',
  'code_long',
  'description_missing',
  'description_long',
  'subject_missing',
  'subject_unknown',
  'grade_missing',
  'grade_unknown',
  'grade_date',
  'category_unknown',
  'repeated',
] as const;
export type StandardRowProblem = (typeof standardRowProblems)[number];

export interface CheckedStandardRow extends StandardRowInput {
  readonly problem: StandardRowProblem | null;
  /** For a repeated code: the line that has it first. */
  readonly firstLine?: number;
}

const gradeIndex = (grade: GradeLevel) => gradeLevels.indexOf(grade);

function readGrade(text: string): GradeLevel | null {
  const words = text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\b(?:grado|grade|grados|grades)\b/gu, '')
    .trim();
  if (/^(?:k|kg|kinder|kindergarten)$/u.test(words)) return 'K';
  const number = /^(\d{1,2})(?:st|nd|rd|th|ro|do|to|mo|vo|no|o|º|°)?$/u.exec(words)?.[1];
  const grade = number === undefined ? '' : String(Number(number));
  return isGradeLevel(grade) ? grade : null;
}

function readRange(text: string): GradeLevel[] | null {
  const ends = text.split(/\s*[-–—]\s*|\s+(?:a|to)\s+/iu).map(readGrade);
  const [first, last = first] = ends;
  if (ends.length > 2 || first == null || last == null) return null;
  const [from, to] = [gradeIndex(first), gradeIndex(last)];
  return from > to ? null : gradeLevels.slice(from, to + 1);
}

/** "3", "K", "Grado 3", "3-5", "3 a 5" or "9, 11" as grades in order; null when unclear. */
export function readGrades(text: string): GradeLevel[] | null {
  const parts = text.split(/[,;/]/u).map((part) => readRange(part.trim()));
  const found = new Set<GradeLevel>();
  for (const part of parts) {
    if (part === null) return null;
    for (const grade of part) found.add(grade);
  }
  return gradeLevels.filter((grade) => found.has(grade));
}

/** Spreadsheets turn "3-5" into a date: "5-Mar" or "3/5/2026". */
const looksLikeDate = (text: string): boolean =>
  /^\d{1,2}[-/ ]\p{L}{3,}\.?$|^\p{L}{3,}\.?[-/ ]\d{1,2}$|^\d{1,4}[-/]\d{1,2}[-/]\d{1,4}$/u.test(
    text,
  );

const includes = <T extends string>(values: readonly T[], value: string): value is T =>
  (values as readonly string[]).includes(value);

function readRow(row: StandardRowInput): OwnStandard | StandardRowProblem {
  const code = row.code.trim();
  const description = row.description.trim();
  const grade = row.grade.trim();
  if (code === '') return 'code_missing';
  if (/[\s,]/u.test(code)) return 'code_spaces';
  if (code.length > maxTypedCodeLength) return 'code_long';
  if (description === '') return 'description_missing';
  if (description.length > maxOwnDescription) return 'description_long';
  if (row.subject.trim() === '') return 'subject_missing';
  if (!includes(assistantSubjects, row.subject)) return 'subject_unknown';
  if (grade === '') return 'grade_missing';
  if (looksLikeDate(grade)) return 'grade_date';
  const grades = readGrades(grade);
  if (grades === null) return 'grade_unknown';
  const category = row.category.trim();
  if (category !== '' && !includes(standardDomains, category)) return 'category_unknown';
  return {
    code,
    description,
    subject: row.subject,
    grades,
    category: category === '' ? null : category,
  };
}

/**
 * Checks every row, so the school can fix them all at once. A standard listed once per grade
 * becomes one standard with those grades; a code used for two standards is a problem.
 */
export function checkStandardRows(rows: readonly StandardRowInput[]): {
  readonly rows: readonly CheckedStandardRow[];
  readonly standards: readonly OwnStandard[];
} {
  const kept = new Map<string, { readonly line: number; standard: OwnStandard }>();
  const checked = rows.map((row): CheckedStandardRow => {
    const read = readRow(row);
    if (typeof read === 'string') return { ...row, problem: read };
    const first = kept.get(read.code);
    if (first === undefined) {
      kept.set(read.code, { line: row.line, standard: read });
      return { ...row, problem: null };
    }
    const { standard } = first;
    if (standard.description !== read.description || standard.subject !== read.subject) {
      return { ...row, problem: 'repeated', firstLine: first.line };
    }
    const grades = new Set([...standard.grades, ...read.grades]);
    first.standard = { ...standard, grades: gradeLevels.filter((grade) => grades.has(grade)) };
    return { ...row, problem: null };
  });
  return { rows: checked, standards: [...kept.values()].map(({ standard }) => standard) };
}

/** A school's list from rows that are all good, once someone confirms the school may use it. */
export function createSchoolStandards(input: {
  readonly schoolId: SchoolId;
  readonly name: string;
  readonly rows: readonly StandardRowInput[];
  readonly allowed: boolean;
  readonly by: UserId;
  readonly now: Date;
}): Result<SchoolStandards, ValidationError> {
  const name = requiredText('name', input.name, maxOwnListName);
  if (!name.ok) return name;
  if (input.rows.length === 0) return invalid('rows', 'required');
  if (input.rows.length > maxOwnStandards) return invalid('rows', 'out_of_range');
  const { rows, standards } = checkStandardRows(input.rows);
  if (rows.some(({ problem }) => problem !== null)) return invalid('rows', 'invalid_format');
  if (!input.allowed) return invalid('allowed', 'required');
  return ok({
    schoolId: input.schoolId,
    name: name.value,
    standards,
    confirmedBy: input.by,
    confirmedAt: input.now,
  });
}
