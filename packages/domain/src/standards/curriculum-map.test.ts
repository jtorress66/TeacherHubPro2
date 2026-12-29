import { describe, expect, it } from 'vitest';
import type { AssignmentId, ClassId, StudentId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import {
  classMap,
  createMapBasis,
  filterMap,
  mapBasisKey,
  schoolMaps,
  type ClassMapInput,
  type MapBasis,
} from './curriculum-map.ts';
import { officialStandards } from './standards-list.ts';

const day = (text: string) => text as LocalDate;
const basis: MapBasis = {
  standardsList: 'common_core',
  subject: 'math',
  grade: '4',
  course: null,
};
const equivalence = 'CCSS.Math.Content.4.NF.A.1';
const compare = 'CCSS.Math.Content.4.NF.A.2';
const joining = 'CCSS.Math.Content.4.NF.B.3';
/** As the list writes it, and as some teachers type it. */
const joiningParts = ['CCSS.Math.Content.4.NF.B.3a', 'CCSS.Math.Content.4.NF.B.3.b'];

const students = ['s1', 's2', 's3', 's4', 's5'] as StudentId[];
const input = (changes: Partial<ClassMapInput> = {}): ClassMapInput => ({
  basis,
  book: officialStandards,
  taught: [],
  today: day('2026-12-25'),
  plannedWeeks: [],
  assignments: [],
  grades: [],
  studentIds: students,
  games: [],
  ...changes,
});
const quiz = (id: string, standards: string[]) => ({
  id: id as AssignmentId,
  points: 10,
  standards,
  questions: [],
});
const scores = (id: string, values: number[]) =>
  values.map((score, i) => ({
    assignmentId: id as AssignmentId,
    studentId: students[i] ?? ('s1' as StudentId),
    status: 'graded' as const,
    score,
  }));
const rowOf = (map: ReturnType<typeof classMap>, code: string) => {
  const row = map.rows.find((r) => r.standard.code === code);
  if (row === undefined) throw new Error(`no row for ${code}`);
  return row;
};

describe('choosing what a class’s map follows', () => {
  const ask = (changes: Partial<Parameters<typeof createMapBasis>[0]> = {}) =>
    createMapBasis(
      { standardsList: 'common_core', subject: 'math', grade: '4', ...changes },
      officialStandards,
    );

  it('takes a list, a subject and a grade that have standards', () => {
    expect(ask()).toEqual({ ok: true, value: basis });
  });

  it.each([
    [{ standardsList: 'ohio' }, 'standardsList'],
    // The school has no list of its own.
    [{ standardsList: 'own' }, 'standardsList'],
    [{ subject: '' }, 'subject'],
    // Common Core has nothing for art.
    [{ subject: 'art' }, 'subject'],
    [{ grade: '14' }, 'grade'],
  ])('refuses %o', (changes, field) => {
    expect(ask(changes)).toMatchObject({ ok: false, error: { field } });
  });

  it('asks for the high school course instead of guessing it', () => {
    const texas = { standardsList: 'texas', grade: '9' };
    expect(ask(texas)).toEqual({
      ok: false,
      error: { field: 'standardsCourse', code: 'required' },
    });
    expect(ask({ ...texas, course: 'Algebra1' })).toMatchObject({
      ok: true,
      value: { course: 'Algebra1' },
    });
  });
});

describe('a class’s curriculum map', () => {
  it('shows every standard of the grade, the ones not started too', () => {
    const map = classMap(input());
    expect(map.rows.map((r) => r.standard.code)).toContain(equivalence);
    expect(rowOf(map, equivalence)).toMatchObject({
      plannedWeeks: [],
      taughtOn: null,
      tested: false,
      learned: false,
    });
    expect(map.summary).toEqual({
      standards: map.rows.length,
      notStarted: map.rows.length,
      planned: 0,
      taught: 0,
      tested: 0,
      learned: 0,
      behind: 0,
    });
  });

  it('counts a lettered part with the standard it belongs to, as one row', () => {
    const map = classMap(
      input({ plannedWeeks: [{ weekStart: day('2026-11-02'), codes: joiningParts }] }),
    );
    const codes = map.rows.map((r) => r.standard.code);
    expect(codes.filter((code) => code.startsWith(joining))).toEqual([joining]);
    expect(map.otherCodes).toBe(1);
    expect(rowOf(map, joining).plannedWeeks).toEqual([day('2026-11-02')]);
  });

  it('plans a standard with the courses shared with the class, never as taught', () => {
    const map = classMap(input({ courses: [{ standards: [compare] }, { standards: [compare] }] }));
    expect(rowOf(map, compare)).toMatchObject({ courses: 2, planned: true, taughtOn: null });
    expect(rowOf(map, joining)).toMatchObject({ courses: 0 });
  });

  it('plans a standard with the class’s presentations too, never as taught', () => {
    const presentations = [
      { standards: [equivalence, 'CCSS.Math.Content.4.NF.B.3a'] },
      { standards: [equivalence, 'NOT.ON.MAP'] },
    ];
    const map = classMap(input({ presentations }));
    expect(rowOf(map, equivalence)).toMatchObject({
      plannedWeeks: [],
      presentations: 2,
      planned: true,
      taughtOn: null,
    });
    expect(rowOf(map, joining)).toMatchObject({ presentations: 1, planned: true });
    expect(rowOf(map, compare)).toMatchObject({ presentations: 0, planned: false });
    expect(map.summary).toMatchObject({ planned: 2, taught: 0 });
    expect(map.otherCodes).toBe(1);
    expect(filterMap(map.rows, 'started')).toHaveLength(2);
    const school = schoolMaps([{ classId: 'c1' as ClassId, basis, map }])[0];
    expect(school?.rows.find((r) => r.standard.code === equivalence)?.planned).toBe(1);
  });

  it('never takes a planned standard as taught: only the teacher says so', () => {
    const plannedWeeks = [{ weekStart: day('2026-09-07'), codes: [equivalence] }];
    expect(rowOf(classMap(input({ plannedWeeks })), equivalence).taughtOn).toBeNull();
    const taught = [{ code: equivalence, taughtOn: day('2026-09-11') }];
    const map = classMap(input({ plannedWeeks, taught }));
    expect(rowOf(map, equivalence).taughtOn).toBe(day('2026-09-11'));
    expect(map.summary).toMatchObject({ planned: 1, taught: 1, tested: 0 });
  });

  it('is tested once there are confirmed results, and learned at 80% or more', () => {
    const map = classMap(
      input({
        assignments: [quiz('a1', [equivalence]), quiz('a2', [compare]), quiz('a3', [joining])],
        grades: [...scores('a1', [8, 8, 8, 8, 8]), ...scores('a2', [7, 8, 8, 8, 8])],
      }),
    );
    expect(rowOf(map, equivalence)).toMatchObject({ average: 80, tested: true, learned: true });
    expect(rowOf(map, compare)).toMatchObject({ average: 78, tested: true, learned: false });
    // Given, but nothing confirmed yet.
    expect(rowOf(map, joining)).toMatchObject({ assignments: 1, tested: false, learned: false });
    expect(map.summary).toMatchObject({ tested: 2, learned: 1 });
  });

  it('filters what is started, not started, taught but not tested, and needing work', () => {
    const { rows } = classMap(
      input({
        taught: [
          { code: equivalence, taughtOn: day('2026-09-11') },
          { code: compare, taughtOn: day('2026-09-18') },
        ],
        assignments: [quiz('a1', [compare])],
        grades: scores('a1', [5, 5, 5, 5, 5]),
      }),
    );
    const codes = (filter: Parameters<typeof filterMap>[1]) =>
      filterMap(rows, filter).map((r) => r.standard.code);
    expect(codes(null)).toHaveLength(rows.length);
    expect(codes('started')).toEqual([equivalence, compare]);
    expect(codes('not_started')).toHaveLength(rows.length - 2);
    expect(codes('to_test')).toEqual([equivalence]);
    expect(codes('needs_work')).toEqual([compare]);
  });

  it('says how many codes the class used that are not on this map', () => {
    const plannedWeeks = [{ weekStart: day('2026-11-02'), codes: ['4.N.1.1', equivalence] }];
    const assignments = [quiz('a1', ['ESCUELA.7', '4.N.1.1'])];
    expect(classMap(input({ plannedWeeks, assignments })).otherCodes).toBe(2);
  });

  it('is empty, not broken, when the school removed the list it followed', () => {
    const map = classMap(input({ basis: { ...basis, standardsList: 'own' } }));
    expect(map.rows).toEqual([]);
  });
});

describe('a class’s map and the school’s schedule', () => {
  const schedule = { firstMonth: 8, months: { [equivalence]: 10, [compare]: 10, [joining]: 12 } };
  const today = day('2026-12-25');

  it('says nothing about time while the school has no schedule', () => {
    const map = classMap(input({ today }));
    expect(map.scheduled).toBe(false);
    expect(rowOf(map, equivalence)).toMatchObject({ month: null, timing: null });
  });

  it('shows each standard’s month and which ones are behind', () => {
    const taught = [{ code: compare, taughtOn: day('2026-10-09') }];
    const map = classMap(input({ today, schedule, taught }));
    expect(map.scheduled).toBe(true);
    expect(rowOf(map, equivalence)).toMatchObject({ month: 10, timing: 'behind' });
    expect(rowOf(map, compare)).toMatchObject({ month: 10, timing: 'on_time' });
    expect(rowOf(map, joining)).toMatchObject({ month: 12, timing: 'on_time' });
    expect(map.summary.behind).toBe(1);
    expect(filterMap(map.rows, 'behind').map((r) => r.standard.code)).toEqual([equivalence]);
    expect(map.rows.filter((r) => r.timing === 'not_scheduled')).toHaveLength(map.rows.length - 3);
  });
});

describe('earlier skills on a class’s map', () => {
  const [first, second] = ['CCSS.Math.Content.3.NF.A.1', 'CCSS.Math.Content.3.NF.A.2'] as const;
  const struggling = {
    assignments: [quiz('a1', [equivalence]), quiz('a2', [compare])],
    grades: [...scores('a1', [5, 5, 5, 5, 5]), ...scores('a2', [9, 9, 9, 9, 9])],
  };

  it('suggests them only where the class tested and is not on track', () => {
    const map = classMap(input(struggling));
    expect(rowOf(map, equivalence).earlier.map((e) => e.standard.code)).toContain(first);
    expect(rowOf(map, equivalence).earlier.every((e) => !e.chosen)).toBe(true);
    expect(rowOf(map, compare).earlier).toEqual([]);
    expect(rowOf(map, joining).earlier).toEqual([]);
  });

  it('marks the ones the teacher chose, for that standard only', () => {
    const reviews = [
      { code: equivalence, earlier: second },
      { code: joining, earlier: first },
    ];
    const chosen = rowOf(classMap(input({ ...struggling, reviews })), equivalence).earlier;
    expect(chosen.filter((e) => e.chosen).map((e) => e.standard.code)).toEqual([second]);
  });
});

describe('the school’s maps', () => {
  const one = (id: string, changes: Partial<ClassMapInput> = {}) => ({
    classId: id as ClassId,
    basis,
    map: classMap(input(changes)),
  });
  const taught = [{ code: equivalence, taughtOn: day('2026-09-11') }];

  it('counts classes at each stage, one map for each list, subject and grade', () => {
    const fifth = { ...basis, grade: '5' as const };
    const maps = schoolMaps([
      one('c1', { taught }),
      one('c2'),
      { classId: 'c3' as ClassId, basis: fifth, map: classMap(input({ basis: fifth })) },
    ]);
    expect(maps.map(({ key, classes }) => [key, classes])).toEqual([
      [mapBasisKey(basis), 2],
      [mapBasisKey(fifth), 1],
    ]);
    const row = maps[0]?.rows.find((r) => r.standard.code === equivalence);
    expect(row).toMatchObject({ planned: 0, taught: 1, tested: 0, learned: 0 });
  });

  it('keeps the results of a class with fewer than five scored students out of "learned"', () => {
    const results = (count: number) => ({
      assignments: [quiz('a1', [equivalence])],
      grades: scores(
        'a1',
        Array.from({ length: count }, () => 10),
      ),
    });
    const [map] = schoolMaps([one('c1', results(5)), one('c2', results(4))]);
    const row = map?.rows.find((r) => r.standard.code === equivalence);
    expect(row).toMatchObject({ tested: 2, learned: 1, tooFew: 1 });
  });

  it('shows the month of each standard and how many classes are behind', () => {
    const schedule = { firstMonth: 8, months: { [equivalence]: 10 } };
    const today = day('2026-12-25');
    const [map] = schoolMaps([
      one('c1', { schedule, today, taught }),
      one('c2', { schedule, today }),
    ]);
    expect(map?.scheduled).toBe(true);
    const row = map?.rows.find((r) => r.standard.code === equivalence);
    expect(row).toMatchObject({ month: 10, behind: 1 });
    expect(schoolMaps([one('c1')])[0]).toMatchObject({ scheduled: false });
  });
});
