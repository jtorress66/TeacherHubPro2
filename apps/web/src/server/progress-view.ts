import type { ProgressBatchDetail } from '@thp/application';
import type { Translate } from '@thp/i18n';
import { csvText } from './csv.ts';

/** One sending's record as CSV: each student, signed (with the name and time) or still waiting. */
export function progressCsv(
  found: ProgressBatchDetail,
  t: Translate,
  when: Intl.DateTimeFormat,
): string {
  const header = [
    t('progress.col_report'),
    t('consent.col_student'),
    t('documents.col_sent'),
    t('consent.col_answer'),
    t('consent.col_signedBy'),
    t('progress.col_signed'),
  ];
  const rows = found.rows.map(({ student, report }) => [
    found.title,
    `${student.firstName} ${student.lastName}`,
    when.format(report.sentAt),
    t(report.signedAt === null ? 'progress.status_waiting' : 'progress.status_signed'),
    report.signedName ?? '',
    report.signedAt === null ? '' : when.format(report.signedAt),
  ]);
  return csvText([header, ...rows]);
}
