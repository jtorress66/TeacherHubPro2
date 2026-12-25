import { assistantSubjects, type AssistantSubject } from '../assistant/content-request.ts';
import type { ClassId, SchoolId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, type ValidationError } from '../shared/validation.ts';
import { chosenCourse } from './chosen-course.ts';
import { isGradeLevel, type GradeLevel } from './common-core.ts';
import { minStudentsShown } from './school-skills.ts';
import { standardsCoverage, type CoverageInput } from './standards-coverage.ts';
import { isStandardsListId, type StandardsListId } from './standards-list-ids.ts';
import type { StandardInfo, StandardsBook } from './standards-list.ts';

/** What a class's map follows: a list, and the subject, grade and course in it. */
export interface MapBasis {
  readonly standardsList: StandardsListId;
  readonly subject: AssistantSubject;
  readonly grade: GradeLevel;
  /** The high school course, for a list that goes by course. */
  readonly course: string | null;
}

/** A standard the teacher said they taught, and the day. */
export interface TaughtStandard {
  readonly code: string;
  readonly taughtOn: LocalDate;
}

/** A class's map as it is kept: its choice, and what its teacher marked as taught. */
export interface ClassMapRecord {
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  readonly basis: MapBasis;
  readonly taught: readonly TaughtStandard[];
}

const isSubject = (value: string): value is AssistantSubject =>
  (assistantSubjects as readonly string[]).includes(value);

/** The standards a map follows: none for a list the school no longer has. */
const listed = ({ standardsList, subject, grade, course }: MapBasis, book: StandardsBook) =>
  book.lists[standardsList]?.codesFor(subject, grade, course) ?? [];

/** Checks what a teacher chose for a map: it must have standards, and a course is never guessed. */
export function createMapBasis(
  input: {
    readonly standardsList: string;
    readonly subject: string;
    readonly grade: string;
    readonly course?: string | null;
  },
  book: StandardsBook,
): Result<MapBasis, ValidationError> {
  const { standardsList, subject, grade } = input;
  if (!isStandardsListId(standardsList) || book.lists[standardsList] === undefined) {
    return invalid('standardsList', 'not_allowed');
  }
  if (subject === '') return invalid('subject', 'required');
  if (!isSubject(subject)) return invalid('subject', 'not_allowed');
  if (grade === '') return invalid('grade', 'required');
  if (!isGradeLevel(grade)) return invalid('grade', 'not_allowed');
  const course = chosenCourse({ standardsList, subject, grade, course: input.course });
  if (!course.ok) return course;
  const basis: MapBasis = { standardsList, subject, grade, course: course.value };
  return listed(basis, book).length === 0 ? invalid('subject', 'not_allowed') : ok(basis);
}

/** The same for classes that follow the same list, subject, grade and course. */
export const mapBasisKey = ({ standardsList, subject, grade, course }: MapBasis): string =>
  [standardsList, subject, grade, ...(course === null ? [] : [course])].join('.');

/** One standard on a class's map: how far the class is with it. */
export interface MapRow {
  readonly standard: StandardInfo;
  readonly plannedWeeks: readonly LocalDate[];
  /** The day the teacher marked it as taught; null until they do. */
  readonly taughtOn: LocalDate | null;
  /** The assignments that test it, with results or not. */
  readonly assignments: number;
  /** The class average of confirmed results, in whole percent; null without any. */
  readonly average: number | null;
  readonly studentsScored: number;
  /** It has confirmed results. */
  readonly tested: boolean;
  /** The class average is on track. */
  readonly learned: boolean;
}

export interface MapSummary {
  readonly standards: number;
  /** Neither planned, taught nor tested yet. */
  readonly notStarted: number;
  readonly planned: number;
  readonly taught: number;
  readonly tested: number;
  readonly learned: number;
}

export interface ClassMap {
  /** Every standard of the grade, in the documents' order. */
  readonly rows: readonly MapRow[];
  readonly summary: MapSummary;
  /** Codes the class planned or tested that this map does not have. */
  readonly otherCodes: number;
}

export interface ClassMapInput extends Omit<CoverageInput, 'describe'> {
  readonly basis: MapBasis;
  readonly book: StandardsBook;
  readonly taught: readonly TaughtStandard[];
}

/** The standard a code is a part of ("….3a" and "….3.a" of "….3"), or the code itself. */
function wholeOf(code: string, codes: ReadonlySet<string>): string {
  const lettered = /^(.*\d)[a-z]$/u.exec(code)?.[1];
  let whole = lettered !== undefined && codes.has(lettered) ? lettered : code;
  for (let cut = code.lastIndexOf('.'); cut > 0; cut = code.lastIndexOf('.', cut - 1)) {
    const shorter = code.slice(0, cut);
    if (codes.has(shorter)) whole = shorter;
  }
  return whole;
}

const isStarted = (row: MapRow) =>
  row.plannedWeeks.length > 0 || row.taughtOn !== null || row.assignments > 0;

/**
 * A class's curriculum map: every standard of its grade, whether it is planned, taught, tested
 * and learned. Planned and tested come from the class's plans and confirmed results; only the
 * teacher says a standard was taught. Lettered parts count with their standard.
 */
export function classMap(input: ClassMapInput): ClassMap {
  const { basis, book } = input;
  const codes = new Set(listed(basis, book).map(({ code }) => code));
  const whole = (code: string) => wholeOf(code, codes);
  const wholes = (all: readonly string[]) => [...new Set(all.map(whole))];
  const coverage = new Map(
    standardsCoverage({
      ...input,
      describe: book.describe,
      plannedWeeks: input.plannedWeeks.map((week) => ({ ...week, codes: wholes(week.codes) })),
      assignments: input.assignments.map((a) => ({ ...a, standards: wholes(a.standards) })),
    }).map((row) => [row.standard.code, row]),
  );
  const taught = new Map(input.taught.map(({ code, taughtOn }) => [code, taughtOn]));
  const rows = wholes([...codes]).map((code): MapRow => {
    const found = coverage.get(code);
    const average = found?.average ?? null;
    return {
      standard: book.describe(code),
      plannedWeeks: found?.plannedWeeks ?? [],
      taughtOn: taught.get(code) ?? null,
      assignments: found?.assignments ?? 0,
      average,
      studentsScored: found?.studentsScored ?? 0,
      tested: average !== null,
      learned: found?.status === 'on_track',
    };
  });
  const count = (has: (row: MapRow) => boolean) => rows.filter(has).length;
  const used = [
    ...input.plannedWeeks.flatMap((week) => week.codes),
    ...input.assignments.flatMap((a) => a.standards),
  ];
  return {
    rows,
    summary: {
      standards: rows.length,
      notStarted: count((row) => !isStarted(row)),
      planned: count((row) => row.plannedWeeks.length > 0),
      taught: count((row) => row.taughtOn !== null),
      tested: count((row) => row.tested),
      learned: count((row) => row.learned),
    },
    otherCodes: new Set(used.filter((code) => !codes.has(code))).size,
  };
}

/** Which standards a map's filter shows. */
export const mapFilters = ['started', 'not_started', 'to_test', 'needs_work'] as const;
export type MapFilter = (typeof mapFilters)[number];

const shows: Readonly<Record<MapFilter, (row: MapRow) => boolean>> = {
  started: isStarted,
  not_started: (row) => !isStarted(row),
  /** Taught, and no results yet. */
  to_test: (row) => row.taughtOn !== null && !row.tested,
  /** Tested, and the class is not on track. */
  needs_work: (row) => row.tested && !row.learned,
};

export const filterMap = (rows: readonly MapRow[], filter: MapFilter | null): readonly MapRow[] =>
  filter === null ? rows : rows.filter(shows[filter]);

/** One standard across the classes that follow the same map: how many are at each stage. */
export interface SchoolMapRow {
  readonly standard: StandardInfo;
  readonly planned: number;
  readonly taught: number;
  readonly tested: number;
  readonly learned: number;
  /** Tested classes whose results stay hidden: fewer than five students have a score. */
  readonly tooFew: number;
}

export interface SchoolMap {
  readonly key: string;
  readonly basis: MapBasis;
  /** How many classes follow it. */
  readonly classes: number;
  readonly rows: readonly SchoolMapRow[];
}

/**
 * The school's maps, one for each list, subject, grade and course its classes follow, with counts
 * of classes only: no class, teacher or student is named, and a small class's results are left out.
 */
export function schoolMaps(
  classes: readonly {
    readonly classId: ClassId;
    readonly basis: MapBasis;
    readonly map: ClassMap;
  }[],
): SchoolMap[] {
  const groups = new Map<string, { basis: MapBasis; maps: ClassMap[] }>();
  for (const { basis, map } of classes) {
    const key = mapBasisKey(basis);
    const group = groups.get(key) ?? { basis, maps: [] };
    groups.set(key, group);
    group.maps.push(map);
  }
  return [...groups].map(([key, { basis, maps }]) => ({
    key,
    basis,
    classes: maps.length,
    rows: (maps[0]?.rows ?? []).map(({ standard }, index): SchoolMapRow => {
      const same = maps.flatMap((map) => map.rows[index] ?? []);
      const count = (has: (row: MapRow) => boolean) => same.filter(has).length;
      const isShown = (row: MapRow) => row.studentsScored >= minStudentsShown;
      return {
        standard,
        planned: count((row) => row.plannedWeeks.length > 0),
        taught: count((row) => row.taughtOn !== null),
        tested: count((row) => row.tested),
        learned: count((row) => row.learned && isShown(row)),
        tooFew: count((row) => row.tested && !isShown(row)),
      };
    }),
  }));
}
