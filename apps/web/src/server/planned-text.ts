import type { LocalDate, StandardCoverage } from '@thp/domain';
import type { createTranslator } from '@thp/i18n';

/** Where a class planned a standard: its plans' weeks, then how many presentations; '' for none. */
export const plannedText = (
  t: ReturnType<typeof createTranslator>,
  row: Pick<StandardCoverage, 'plannedWeeks' | 'presentations'>,
  day: (date: LocalDate) => string,
): string =>
  [
    ...row.plannedWeeks.map(day),
    ...(row.presentations === 0
      ? []
      : [t('standards.mapPresentations', { count: row.presentations })]),
  ].join(', ');
