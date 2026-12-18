import type { AccessLogRow } from '@thp/application';
import type { Translate } from '@thp/i18n';
import { csvText } from './csv.ts';

/** The access log as CSV, one line per entry in the order given (newest first). */
export function accessLogCsv(rows: readonly AccessLogRow[], t: Translate): string {
  const header = [
    t('skills.privacyAccessDay'),
    t('skills.privacyAccessPerson'),
    t('skills.privacyAccessStudent'),
    t('skills.privacyAccessClass'),
    t('skills.privacyAccessRecord'),
  ];
  return csvText([
    header,
    ...rows.map((row) => [
      row.view.day,
      row.viewerName,
      row.studentName,
      row.className,
      t(`skills.privacyRecord_${row.view.kind}`),
    ]),
  ]);
}
