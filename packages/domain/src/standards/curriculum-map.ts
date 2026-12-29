import { assistantSubjects, type AssistantSubject } from '../assistant/content-request.ts';
import type { ClassId, SchoolId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, type ValidationError } from '../shared/validation.ts';
import { chosenCourse } from './chosen-course.ts';
import { isGradeLevel, type GradeLevel } from './common-core.ts';
import { earlierSkills } from './earlier-skills.ts';
import { minStudentsShown } from './school-skills.ts';
import { standardsCoverage, type CoverageInput } from './standards-coverage.ts';
import { isStandardsListId, type StandardsListId } from './standards-list-ids.ts';
import type { StandardInfo, StandardsBook } from './standards-list.ts';
import { scheduleStatus, type ScheduleMonths, type ScheduleStatus } from './standards-schedule.ts';
import { wholeOf } from './whole-standard.ts';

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

/** An earlier standard the teacher chose to review with the class, before one on the map. */
export interface ChosenReview {
  readonly code: string;
  readonly earlier: string;
}

/** A class's map as it is kept: its choice, and what its teacher marked and chose. */
export interface ClassMapRecord {
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  readonly basis: MapBasis;
  readonly taught: readonly TaughtStandard[];
  readonly reviews: readonly ChosenReview[];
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

/** The standards on a map, in the documents' order: lettered parts belong to their standard. */
export function mapStandards(basis: MapBasis, book: StandardsBook): readonly string[] {
  const codes = new Set(listed(basis, book).map(({ code }) => code));
  return [...new Set([...codes].map((code) => wholeOf(code, codes)))];
}

/** The same for classes that follow the same list, subject, grade and course. */
export const mapBasisKey = ({ standardsList, subject, grade, course }: MapBasis): string =>
  [standardsList, subject, grade, ...(course === null ? [] : [course])].join('.');

/** A standard of the grade before that builds up to one on the map. */
export interface EarlierSkill {
  readonly standard: StandardInfo;
  /** The teacher chose to review it. */
  readonly chosen: boolean;
}

/** One standard on a class's map: how far the class is with it. */
export interface MapRow {
  readonly standard: StandardInfo;
  readonly plannedWeeks: readonly LocalDate[];
  /** How many of the class's presentations teach it. */
  readonly presentations: number;
  /** How many of the class's courses teach it. */
  readonly courses: number;
  /** It is in a lesson plan, a presentation or a course of the class. */
  readonly planned: boolean;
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
  /** The month the school planned it for, 1 to 12. */
  readonly month: number | null;
  /** Where it is in the school's schedule; null while the school has none for this map. */
  readonly timing: ScheduleStatus | null;
  /** Suggested only where the class tested it and is not on track. */
  readonly earlier: readonly EarlierSkill[];
}

export interface MapSummary {
  readonly standards: number;
  /** Neither planned, taught nor tested yet. */
  readonly notStarted: number;
  readonly planned: number;
  readonly taught: number;
  readonly tested: number;
  readonly learned: number;
  /** Their month is over and they are not taught yet. */
  readonly behind: number;
}

export interface ClassMap {
  /** Every standard of the grade, in the documents' order. */
  readonly rows: readonly MapRow[];
  readonly summary: MapSummary;
  /** The school has a schedule for this map. */
  readonly scheduled: boolean;
  /** Codes the class planned or tested that this map does not have. */
  readonly otherCodes: number;
}

export interface ClassMapInput extends Omit<CoverageInput, 'describe'> {
  readonly basis: MapBasis;
  readonly book: StandardsBook;
  readonly taught: readonly TaughtStandard[];
  readonly today: LocalDate;
  readonly schedule?: ScheduleMonths | null;
  readonly reviews?: readonly ChosenReview[];
}

const isStarted = (row: MapRow) => row.planned || row.taughtOn !== null || row.assignments > 0;

/**
 * A class's curriculum map: every standard of its grade, whether it is planned, taught, tested
 * and learned. Planned comes from the class's plans, presentations and courses, and tested from confirmed
 * results; only the teacher says a standard was taught. Lettered parts count with their standard. With the school's
 * schedule, it also says which are behind; and where the class is not on track, which standards of
 * the grade before could help.
 */
export function classMap(input: ClassMapInput): ClassMap {
  const { basis, book, today, schedule = null, reviews = [] } = input;
  const codes = new Set(listed(basis, book).map(({ code }) => code));
  const whole = (code: string) => wholeOf(code, codes);
  const wholes = (all: readonly string[]) => [...new Set(all.map(whole))];
  const coverage = new Map(
    standardsCoverage({
      ...input,
      describe: book.describe,
      plannedWeeks: input.plannedWeeks.map((week) => ({ ...week, codes: wholes(week.codes) })),
      presentations: input.presentations?.map((p) => ({ standards: wholes(p.standards) })) ?? [],
      courses: input.courses?.map((c) => ({ standards: wholes(c.standards) })) ?? [],
      assignments: input.assignments.map((a) => ({ ...a, standards: wholes(a.standards) })),
    }).map((row) => [row.standard.code, row]),
  );
  const taught = new Map(input.taught.map(({ code, taughtOn }) => [code, taughtOn]));
  const isChosen = (code: string, earlier: string) =>
    reviews.some((review) => review.code === code && review.earlier === earlier);
  const rows = wholes([...codes]).map((code): MapRow => {
    const found = coverage.get(code);
    const plannedWeeks = found?.plannedWeeks ?? [];
    const presentations = found?.presentations ?? 0;
    const courses = found?.courses ?? 0;
    const average = found?.average ?? null;
    const learned = found?.status === 'on_track';
    const taughtOn = taught.get(code) ?? null;
    const month = schedule?.months[code] ?? null;
    return {
      standard: book.describe(code),
      plannedWeeks,
      presentations,
      courses,
      planned: plannedWeeks.length > 0 || presentations > 0 || courses > 0,
      taughtOn,
      assignments: found?.assignments ?? 0,
      average,
      studentsScored: found?.studentsScored ?? 0,
      tested: average !== null,
      learned,
      month,
      timing:
        schedule === null
          ? null
          : scheduleStatus({ month, firstMonth: schedule.firstMonth, today, taughtOn }),
      earlier:
        average === null || learned
          ? []
          : earlierSkills(code, basis, book).map((standard) => ({
              standard,
              chosen: isChosen(code, standard.code),
            })),
    };
  });
  const count = (has: (row: MapRow) => boolean) => rows.filter(has).length;
  const used = [
    ...input.plannedWeeks.flatMap((week) => week.codes),
    ...(input.presentations ?? []).flatMap((p) => p.standards),
    ...(input.courses ?? []).flatMap((c) => c.standards),
    ...input.assignments.flatMap((a) => a.standards),
  ];
  return {
    rows,
    summary: {
      standards: rows.length,
      notStarted: count((row) => !isStarted(row)),
      planned: count((row) => row.planned),
      taught: count((row) => row.taughtOn !== null),
      tested: count((row) => row.tested),
      learned: count((row) => row.learned),
      behind: count((row) => row.timing === 'behind'),
    },
    scheduled: schedule !== null,
    otherCodes: new Set(used.filter((code) => !codes.has(code))).size,
  };
}

/** Which standards a map's filter shows. */
export const mapFilters = ['started', 'not_started', 'to_test', 'needs_work', 'behind'] as const;
export type MapFilter = (typeof mapFilters)[number];

const shows: Readonly<Record<MapFilter, (row: MapRow) => boolean>> = {
  started: isStarted,
  not_started: (row) => !isStarted(row),
  /** Taught, and no results yet. */
  to_test: (row) => row.taughtOn !== null && !row.tested,
  /** Tested, and the class is not on track. */
  needs_work: (row) => row.tested && !row.learned,
  /** Its month is over, and it is not taught. */
  behind: (row) => row.timing === 'behind',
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
  /** The month the school planned it for. */
  readonly month: number | null;
  /** Classes that have not taught it although its month is over. */
  readonly behind: number;
}

export interface SchoolMap {
  readonly key: string;
  readonly basis: MapBasis;
  /** How many classes follow it. */
  readonly classes: number;
  readonly scheduled: boolean;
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
    scheduled: maps[0]?.scheduled ?? false,
    rows: (maps[0]?.rows ?? []).map(({ standard, month }, index): SchoolMapRow => {
      const same = maps.flatMap((map) => map.rows[index] ?? []);
      const count = (has: (row: MapRow) => boolean) => same.filter(has).length;
      const isShown = (row: MapRow) => row.studentsScored >= minStudentsShown;
      return {
        standard,
        planned: count((row) => row.planned),
        taught: count((row) => row.taughtOn !== null),
        tested: count((row) => row.tested),
        learned: count((row) => row.learned && isShown(row)),
        tooFew: count((row) => row.tested && !isShown(row)),
        month,
        behind: count((row) => row.timing === 'behind'),
      };
    }),
  }));
}
