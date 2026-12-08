import type { ConsentAnswers } from '@thp/application';
import type { Translate } from '@thp/i18n';
import { csvText } from './csv.ts';

/**
 * The record of a request as CSV: one line per answer (oldest first, so a changed mind shows),
 * then one line per student still waiting. Spreadsheets read it as UTF-8.
 */
export function consentCsv(found: ConsentAnswers, t: Translate, when: Intl.DateTimeFormat): string {
  const students = new Map(found.rows.map((row) => [row.student.id as string, row]));
  const header = [
    t('consent.col_request'),
    t('consent.col_student'),
    t('schoolExport.col_class'),
    t('consent.col_answer'),
    t('consent.col_signedBy'),
    t('consent.col_answered'),
  ];
  const answered = found.history.map((answer) => {
    const row = students.get(answer.studentId);
    return [
      found.request.title,
      row === undefined ? '' : `${row.student.firstName} ${row.student.lastName}`,
      row?.className ?? '',
      t(`consent.status_${answer.decision}`),
      answer.signedName,
      when.format(answer.answeredAt),
    ];
  });
  const waiting = found.rows
    .filter((row) => row.status === 'waiting')
    .map((row) => [
      found.request.title,
      `${row.student.firstName} ${row.student.lastName}`,
      row.className,
      t('consent.status_waiting'),
      '',
      '',
    ]);
  return csvText([header, ...answered, ...waiting]);
}
