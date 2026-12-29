import type { LocalDate, StandardCoverage } from '@thp/domain';
import type { createTranslator } from '@thp/i18n';

/** Where a class planned a standard: its plans' weeks, then how many presentations and courses; '' for none. */
export const plannedText = (
  t: ReturnType<typeof createTranslator>,
  row: Pick<StandardCoverage, 'plannedWeeks' | 'presentations' | 'courses'>,
  day: (date: LocalDate) => string,
): string =>
  [
    ...row.plannedWeeks.map(day),
    ...(row.presentations === 0
      ? []
      : [t('standards.mapPresentations', { count: row.presentations })]),
    ...(row.courses === 0 ? [] : [t('courses.mapCourses', { count: row.courses })]),
  ].join(', ');
