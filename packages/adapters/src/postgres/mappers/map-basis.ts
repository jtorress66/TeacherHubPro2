import { assistantSubjects, gradeLevels, standardsListIds, type MapBasis } from '@thp/domain';
import { oneOf } from './columns.ts';

/** What a map or a schedule follows, as columns: the same four in every table that keeps it. */
interface BasisColumns {
  readonly standards_list: string;
  readonly subject: string;
  readonly grade: string;
  readonly course: string | null;
}

export const basisColumns = (basis: MapBasis): BasisColumns => ({
  standards_list: basis.standardsList,
  subject: basis.subject,
  grade: basis.grade,
  course: basis.course,
});

export const basisOf = (row: BasisColumns, table: string): MapBasis => ({
  standardsList: oneOf(standardsListIds, row.standards_list, `${table}.standards_list`),
  subject: oneOf(assistantSubjects, row.subject, `${table}.subject`),
  grade: oneOf(gradeLevels, row.grade, `${table}.grade`),
  course: row.course,
});
