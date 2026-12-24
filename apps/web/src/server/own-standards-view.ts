import type { StandardsCsvError, StandardWords, UseCaseError } from '@thp/application';
import {
  assistantSubjects,
  gradeLevels,
  standardDomains,
  type AssistantSubject,
  type CheckedStandardRow,
  type GradeLevel,
  type StandardDomain,
} from '@thp/domain';
import { createTranslator, locales, type Locale, type MessageKey } from '@thp/i18n';
import { formErrors } from './error-messages.ts';

/** The app's names for subjects and plan categories in all its languages, so any of them reads. */
export const standardWords: StandardWords = {
  subjects: Object.fromEntries(
    locales.flatMap((locale) => {
      const t = createTranslator(locale);
      return assistantSubjects.map((s): [string, AssistantSubject] => [
        t(`assistant.subject_${s}`),
        s,
      ]);
    }),
  ),
  categories: Object.fromEntries(
    locales.flatMap((locale) => {
      const t = createTranslator(locale);
      return standardDomains.map((d): [string, StandardDomain] => [t(`planner.domain_${d}`), d]);
    }),
  ),
};

/** One row of the preview, in the teacher's words. */
export interface PreviewRow {
  readonly line: number;
  readonly code: string;
  readonly description: string;
  readonly subject: string;
  readonly grade: string;
  /** What to fix; null for a good row. */
  readonly problem: string | null;
}

/** The most rows the preview draws, so a long list still opens quickly. */
export const maxPreviewRows = 200;

const isSubject = (value: string): value is AssistantSubject =>
  (assistantSubjects as readonly string[]).includes(value);

/** The rows to fix first, then the others, both in the file's order. */
export function previewRows(rows: readonly CheckedStandardRow[], locale: Locale): PreviewRow[] {
  const t = createTranslator(locale);
  return [...rows.filter((r) => r.problem !== null), ...rows.filter((r) => r.problem === null)]
    .slice(0, maxPreviewRows)
    .map(({ line, code, description, subject, grade, problem, firstLine }) => ({
      line,
      code,
      description,
      subject: isSubject(subject) ? t(`assistant.subject_${subject}`) : subject,
      grade,
      problem: problem === null ? null : problemText(locale, problem, firstLine ?? line),
    }));
}

function problemText(
  locale: Locale,
  problem: NonNullable<CheckedStandardRow['problem']>,
  line: number,
): string {
  const t = createTranslator(locale);
  return problem === 'repeated'
    ? t('ownStandards.problem_repeated', { line })
    : t(`ownStandards.problem_${problem}`);
}

const columnLabels = {
  code: 'ownStandards.col_code',
  description: 'ownStandards.col_description',
  subject: 'ownStandards.col_subject',
  grade: 'ownStandards.col_grade',
  category: 'ownStandards.col_category',
} as const satisfies Record<string, MessageKey>;

/** Why a list was refused, by form field. */
export function ownStandardsErrors(
  error: UseCaseError | StandardsCsvError,
  locale: Locale,
): Record<string, string> {
  const t = createTranslator(locale);
  if (error.code === 'csv_empty') return { text: t('ownStandards.listEmpty') };
  if (error.code === 'csv_too_many_rows') return { text: t('ownStandards.listTooLong') };
  if (error.code === 'csv_missing_columns') {
    const columns = error.columns.map((column) => t(columnLabels[column])).join(', ');
    return { text: t('ownStandards.columnsMissing', { columns }) };
  }
  if ('field' in error && error.field === 'allowed') {
    return { allowed: t('ownStandards.allowedRequired') };
  }
  if ('field' in error && error.field === 'rows') return { text: t('ownStandards.fixFirst') };
  return formErrors(error, locale);
}

/** The subjects a list covers, each with its grades, in the app's order. */
export function coveredBy(
  standards: readonly {
    readonly subject: AssistantSubject;
    readonly grades: readonly GradeLevel[];
  }[],
): Partial<Record<AssistantSubject, GradeLevel[]>> {
  const covered: Partial<Record<AssistantSubject, GradeLevel[]>> = {};
  for (const subject of assistantSubjects) {
    const grades = new Set(standards.filter((s) => s.subject === subject).flatMap((s) => s.grades));
    if (grades.size > 0) covered[subject] = gradeLevels.filter((grade) => grades.has(grade));
  }
  return covered;
}
