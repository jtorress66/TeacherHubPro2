import { describe, expect, it } from 'vitest';
import type { AttendanceSession } from '../attendance/attendance-session.ts';
import type {
  AssignmentId,
  AttendanceSessionId,
  ClassId,
  PilotId,
  SchoolId,
  StudentId,
} from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import type { SkillAssignment } from '../standards/student-skills.ts';
import {
  measurePeriod,
  pilotMeasures,
  type PilotClassData,
  type PilotData,
} from './pilot-measures.ts';
import {
  byPilotOrder,
  daysCounted,
  finishPilot,
  isPilotOver,
  newPilot,
  pilotLimits,
  pilotPeriods,
  pilotStatus,
  setPilotLesson,
  type Pilot,
  type PilotInput,
  type PilotReport,
} from './pilot.ts';

const day = (iso: string) => iso as LocalDate;
const today = day('2026-12-18');
const now = new Date('2026-12-18T15:00:00Z');
const classA = 'class-a' as ClassId;
const classB = 'class-b' as ClassId;
const facts = { id: 'pilot-1' as PilotId, schoolId: 'school-a' as SchoolId };
const context = { today, running: false, schoolClasses: [classA, classB] };

const input = (overrides: Partial<PilotInput> = {}): PilotInput => ({
  name: '  Spring pilot ',
  startDate: '2027-01-11',
  endDate: '2027-03-19',
  classIds: [],
  goals: [
    { kind: 'mastery', target: '70' },
    { kind: 'attendance', target: '' },
  ],
  ...overrides,
});

const created = (overrides: Partial<PilotInput> = {}): Pilot => {
  const result = newPilot(facts, input(overrides), context, now);
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
};

const report: PilotReport = {
  before: { from: day('2026-11-01'), to: day('2026-12-10') },
  after: { from: day('2026-12-11'), to: day('2027-01-19') },
  classes: [],
  measures: [],
};

describe('Pilot: setting one up', () => {
  it('trims the name, keeps the goals and targets, and starts unfinished', () => {
    const pilot = created();
    expect(pilot).toMatchObject({
      name: 'Spring pilot',
      startDate: '2027-01-11',
      endDate: '2027-03-19',
      classIds: [],
      goals: [
        { kind: 'mastery', target: 70 },
        { kind: 'attendance', target: null },
      ],
      lesson: null,
      finishedAt: null,
      report: null,
    });
  });

  it('runs from four to twenty-six weeks, both ends counted', () => {
    expect(daysCounted(day('2027-01-11'), day('2027-02-07'))).toBe(28);
    expect(created({ endDate: '2027-02-07' }).endDate).toBe('2027-02-07');
    const short = newPilot(facts, input({ endDate: '2027-02-06' }), context, now);
    expect(short).toEqual({ ok: false, error: { field: 'endDate', code: 'too_short' } });
    expect(created({ endDate: '2027-07-11' }).endDate).toBe('2027-07-11');
    const long = newPilot(facts, input({ endDate: '2027-07-12' }), context, now);
    expect(long).toEqual({ ok: false, error: { field: 'endDate', code: 'too_long' } });
    const backwards = newPilot(facts, input({ endDate: '2027-01-01' }), context, now);
    expect(backwards).toEqual({ ok: false, error: { field: 'endDate', code: 'invalid_order' } });
  });

  it('starts no more than 90 days ago or 180 days ahead', () => {
    expect(created({ startDate: '2026-09-19', endDate: '2026-12-31' }).startDate).toBe(
      '2026-09-19',
    );
    const old = newPilot(facts, input({ startDate: '2026-09-18' }), context, now);
    expect(old).toEqual({ ok: false, error: { field: 'startDate', code: 'not_allowed' } });
    const far = newPilot(
      facts,
      input({ startDate: '2027-06-17', endDate: '2027-08-01' }),
      context,
      now,
    );
    expect(far).toEqual({ ok: false, error: { field: 'startDate', code: 'not_allowed' } });
    const bad = newPilot(facts, input({ startDate: 'soon' }), context, now);
    expect(bad.ok).toBe(false);
  });

  it('needs a name and one to three different goals from the list', () => {
    expect(newPilot(facts, input({ name: ' ' }), context, now)).toEqual({
      ok: false,
      error: { field: 'name', code: 'required' },
    });
    expect(newPilot(facts, input({ goals: [] }), context, now)).toEqual({
      ok: false,
      error: { field: 'goals', code: 'required' },
    });
    const four = (['mastery', 'completion', 'attendance', 'support'] as const).map((kind) => ({
      kind,
      target: '',
    }));
    expect(pilotLimits.goals).toBe(3);
    expect(newPilot(facts, input({ goals: four }), context, now)).toEqual({
      ok: false,
      error: { field: 'goals', code: 'too_large' },
    });
    const twice = [
      { kind: 'support', target: '' },
      { kind: 'support', target: '3' },
    ];
    expect(newPilot(facts, input({ goals: twice }), context, now)).toEqual({
      ok: false,
      error: { field: 'goals', code: 'duplicate' },
    });
    const unknown = [{ kind: 'happiness', target: '' }];
    expect(newPilot(facts, input({ goals: unknown }), context, now).ok).toBe(false);
  });

  it('takes whole-number targets in each goal unit', () => {
    const over = newPilot(
      facts,
      input({ goals: [{ kind: 'mastery', target: '101' }] }),
      context,
      now,
    );
    expect(over).toEqual({
      ok: false,
      error: { field: 'target_mastery', code: 'out_of_range', range: { min: 1, max: 100 } },
    });
    const half = newPilot(
      facts,
      input({ goals: [{ kind: 'support', target: '2.5' }] }),
      context,
      now,
    );
    expect(half.ok).toBe(false);
    expect(created({ goals: [{ kind: 'time_saved', target: '250' }] }).goals).toEqual([
      { kind: 'time_saved', target: 250 },
    ]);
  });

  it("takes only the school's own classes, once each", () => {
    expect(created({ classIds: [classA, classA] }).classIds).toEqual([classA]);
    const theirs = newPilot(facts, input({ classIds: ['class-z'] }), context, now);
    expect(theirs).toEqual({ ok: false, error: { field: 'classIds', code: 'not_allowed' } });
  });

  it('runs one pilot at a time', () => {
    const second = newPilot(facts, input(), { ...context, running: true }, now);
    expect(second).toEqual({ ok: false, error: { field: 'pilot', code: 'not_allowed' } });
  });
});

describe('Pilot: running and finishing', () => {
  const pilot = created({ startDate: '2026-12-11', endDate: '2027-01-19' });

  it('is upcoming before its start, then running, then finished', () => {
    expect(pilotStatus(pilot, day('2026-12-10'))).toBe('upcoming');
    expect(pilotStatus(pilot, day('2026-12-11'))).toBe('running');
    expect(pilotStatus(pilot, day('2027-02-01'))).toBe('running');
    expect(isPilotOver(pilot, day('2027-01-19'))).toBe(false);
    expect(isPilotOver(pilot, day('2027-01-20'))).toBe(true);
    const done = finishPilot(pilot, report, now);
    if (!done.ok) throw new Error('not finished');
    expect(pilotStatus(done.value, day('2026-12-12'))).toBe('finished');
    expect(isPilotOver(done.value, day('2027-02-01'))).toBe(false);
  });

  it('compares the days so far with as many days just before the start', () => {
    expect(pilotPeriods(pilot, day('2026-12-10'))).toBeNull();
    expect(pilotPeriods(pilot, day('2026-12-20'))).toEqual({
      before: { from: '2026-12-01', to: '2026-12-10' },
      after: { from: '2026-12-11', to: '2026-12-20' },
    });
    expect(pilotPeriods(pilot, day('2027-03-01'))).toEqual({
      before: { from: '2026-11-01', to: '2026-12-10' },
      after: { from: '2026-12-11', to: '2027-01-19' },
    });
  });

  it('freezes the report once, and takes "what we learned" only after', () => {
    expect(setPilotLesson(pilot, 'Too early', now)).toEqual({
      ok: false,
      error: { field: 'lesson', code: 'not_allowed' },
    });
    const done = finishPilot(pilot, report, now);
    if (!done.ok) throw new Error('not finished');
    expect(done.value).toMatchObject({ report, finishedAt: now });
    expect(finishPilot(done.value, report, now)).toEqual({
      ok: false,
      error: { field: 'pilot', code: 'not_allowed' },
    });
    const noted = setPilotLesson(done.value, '  Short quizzes helped.  ', now);
    expect(noted.ok && noted.value.lesson).toBe('Short quizzes helped.');
    const cleared = setPilotLesson(done.value, '', now);
    expect(cleared.ok && cleared.value.lesson).toBeNull();
    const long = setPilotLesson(done.value, 'x'.repeat(pilotLimits.lesson + 1), now);
    expect(long.ok).toBe(false);
  });

  it('lists the newest pilot first', () => {
    const older = { ...pilot, id: 'pilot-0' as PilotId, createdAt: new Date('2026-01-01') };
    expect([older, pilot].sort(byPilotOrder).map((p) => p.id)).toEqual(['pilot-1', 'pilot-0']);
  });
});

const students = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: `s${String(i)}` as StudentId,
    name: `S ${String(i)}`,
  }));

const test = (id: string, due: string): SkillAssignment => ({
  id: id as AssignmentId,
  title: id,
  points: 10,
  dueDate: day(due),
  standards: ['CCSS.MATH.3.OA.A.1'],
  questions: [],
});

/** A class of n students; every student scores the given points on each test. */
function classData(
  n: number,
  tests: readonly { readonly test: SkillAssignment; readonly score: number }[],
  extra: Partial<PilotClassData> = {},
): PilotClassData {
  const roster = students(n);
  return {
    evidence: {
      assignments: tests.map((t) => t.test),
      students: roster,
      grades: roster.flatMap((s) =>
        tests.map((t) => ({
          studentId: s.id,
          assignmentId: t.test.id,
          status: 'graded' as const,
          score: t.score,
        })),
      ),
      submissions: [],
      practice: [],
    },
    work: [],
    grades: [],
    attendance: [],
    ...extra,
  };
}

const empty: PilotData = { classes: [], plans: [], approvals: [] };
const before = { from: day('2026-11-01'), to: day('2026-11-30') };
const after = { from: day('2026-12-01'), to: day('2026-12-30') };

describe('Pilot: measures from recorded results', () => {
  it('gives no value without recorded results, never an estimate', () => {
    expect(measurePeriod(empty, after)).toEqual({
      mastery: null,
      completion: null,
      attendance: null,
      support: 0,
      time_saved: 0,
    });
  });

  it('measures mastery as the work due by the last day stood', () => {
    const tests = [
      { test: test('t0', '2026-11-05'), score: 4 },
      { test: test('t1', '2026-11-10'), score: 4 },
      // Ten newer tests fill the latest ten results the level is taken from.
      ...Array.from({ length: 10 }, (_, i) => ({
        test: test(`t${String(i + 2)}`, `2026-12-${String(i + 10)}`),
        score: 10,
      })),
    ];
    const data: PilotData = { ...empty, classes: [classData(6, tests)] };
    const values = { before: measurePeriod(data, before), after: measurePeriod(data, after) };
    expect(values.before.mastery).toBe(0);
    expect(values.after.mastery).toBe(100);
  });

  it('leaves out a class with too few students to show', () => {
    const tests = [{ test: test('t1', '2026-12-05'), score: 10 }];
    const data: PilotData = { ...empty, classes: [classData(4, tests)] };
    expect(measurePeriod(data, after).mastery).toBeNull();
  });

  it('counts work turned in over work turned in or missing, due in the period', () => {
    const roster = students(5);
    const grades = roster.flatMap((s, i) => [
      {
        assignmentId: 'w1' as AssignmentId,
        studentId: s.id,
        status: i === 0 ? 'missing' : 'graded',
      },
      { assignmentId: 'w2' as AssignmentId, studentId: s.id, status: i === 0 ? 'excused' : 'late' },
      { assignmentId: 'w3' as AssignmentId, studentId: s.id, status: 'missing' },
    ]) as PilotClassData['grades'];
    const work = [
      { id: 'w1' as AssignmentId, dueDate: day('2026-12-02') },
      { id: 'w2' as AssignmentId, dueDate: day('2026-12-03') },
      { id: 'w3' as AssignmentId, dueDate: day('2026-11-03') },
    ];
    const data: PilotData = { ...empty, classes: [classData(5, [], { work, grades })] };
    // w1: 4 of 5 turned in; w2: 4 late (counted), 1 excused (left out) → 8 of 9.
    expect(measurePeriod(data, after).completion).toBe(89);
    expect(measurePeriod(data, before).completion).toBe(0);
    const few = classData(5, [], { work, grades: grades.slice(0, 6) });
    expect(measurePeriod({ ...empty, classes: [few] }, after).completion).toBeNull();
  });

  it('counts present and tardy days over the submitted registers in the period', () => {
    const roster = students(5);
    const session = (
      date: string,
      status: 'submitted' | 'open',
      absent: number,
    ): AttendanceSession => ({
      id: `att-${date}` as AttendanceSessionId,
      schoolId: facts.schoolId,
      classId: classA,
      date: day(date),
      status,
      roster: roster.map((s) => s.id),
      records: roster.map((s, i) => ({
        studentId: s.id,
        status: i < absent ? 'absent' : i === 4 ? 'tardy' : 'present',
        minutesLate: null,
        note: null,
      })),
    });
    const attendance = [
      session('2026-12-02', 'submitted', 1),
      session('2026-12-03', 'submitted', 0),
      session('2026-12-04', 'open', 5),
      session('2026-11-20', 'submitted', 2),
    ];
    const data: PilotData = { ...empty, classes: [classData(5, [], { attendance })] };
    expect(measurePeriod(data, after).attendance).toBe(90);
    expect(measurePeriod(data, before).attendance).toBe(60);
  });

  it('counts support plans that worked and hours saved, by the day they were approved', () => {
    const data: PilotData = {
      ...empty,
      plans: [
        { approvedOn: day('2026-12-02'), outcome: 'worked' },
        { approvedOn: day('2026-12-03'), outcome: 'partly' },
        { approvedOn: day('2026-12-04'), outcome: null },
        { approvedOn: day('2026-11-04'), outcome: 'worked' },
      ],
      approvals: [
        { day: day('2026-12-02'), action: 'prep_approved', count: null },
        { day: day('2026-12-05'), action: 'ai_support_plan_approved', count: null },
        { day: day('2026-11-05'), action: 'prep_approved', count: null },
      ],
    };
    expect(measurePeriod(data, after).support).toBe(1);
    expect(measurePeriod(data, before).support).toBe(1);
    // 30 + 20 minutes after, 30 before, in hours to one decimal.
    expect(measurePeriod(data, after).time_saved).toBe(0.8);
    expect(measurePeriod(data, before).time_saved).toBe(0.5);
  });

  it('gives each goal its change and whether it reached its target', () => {
    const was = { mastery: 50, completion: null, attendance: 90, support: 0, time_saved: 1.2 };
    const is = { mastery: 72, completion: 80, attendance: 88, support: 3, time_saved: 4.5 };
    expect(
      pilotMeasures(
        [
          { kind: 'mastery', target: 70 },
          { kind: 'completion', target: null },
          { kind: 'attendance', target: 95 },
          { kind: 'time_saved', target: null },
        ],
        was,
        is,
      ),
    ).toEqual([
      { kind: 'mastery', target: 70, before: 50, after: 72, change: 22, met: true },
      { kind: 'completion', target: null, before: null, after: 80, change: null, met: null },
      { kind: 'attendance', target: 95, before: 90, after: 88, change: -2, met: false },
      { kind: 'time_saved', target: null, before: 1.2, after: 4.5, change: 3.3, met: null },
    ]);
  });
});
