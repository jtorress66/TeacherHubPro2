import { describe, expect, it } from 'vitest';
import type { Pilot, PilotReport } from '../pilots/pilot.ts';
import type { ClassId, ImpactReportId, PilotId, SchoolId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import {
  approvalsByAction,
  byImpactOrder,
  canonicalJson,
  checkImpactInput,
  impactCode,
  impactFingerprintText,
  impactLimits,
  isImpactShareOpen,
  periodBefore,
  pilotsInPeriod,
  publishImpactReport,
  setImpactInTotals,
  setImpactSummary,
  shareImpactReport,
  stopSharingImpact,
  type ImpactContent,
  type ImpactInput,
  type ImpactReport,
} from './impact-report.ts';

const day = (iso: string) => iso as LocalDate;
const today = day('2026-12-19');
const now = new Date('2026-12-19T15:00:00Z');
const classA = 'class-a' as ClassId;
const classB = 'class-b' as ClassId;
const context = { today, schoolClasses: [classA, classB] };

const input = (overrides: Partial<ImpactInput> = {}): ImpactInput => ({
  title: '  Fall semester ',
  from: '2026-08-17',
  to: '2026-12-18',
  classIds: [],
  ...overrides,
});

const errorOf = (overrides: Partial<ImpactInput>) => {
  const result = checkImpactInput(input(overrides), context);
  return result.ok ? null : { field: result.error.field, code: result.error.code };
};

const content: ImpactContent = {
  schoolName: 'Escuela Luna',
  title: 'Fall semester',
  before: { from: day('2026-04-15'), to: day('2026-08-16') },
  during: { from: day('2026-08-17'), to: day('2026-12-18') },
  everyClass: true,
  classes: [{ id: classA, name: 'Math 5', teacher: 'Ana Rivera' }],
  measures: [
    { kind: 'mastery', target: null, before: 40, after: 55, change: 15, met: null },
    { kind: 'attendance', target: null, before: null, after: 93, change: null, met: null },
  ],
  support: {
    approved: 4,
    checked: 3,
    outcomes: { worked: 2, partly: 1, not_worked: 1 },
    compared: 6,
    movedUp: 3,
    averageChange: 12,
  },
  approvals: [{ action: 'ai_grade_approved', approvals: 12 }],
  timeSaved: { minutes: 36, items: [] },
  pilots: [],
};

const published = (overrides: Partial<ImpactReport> = {}): ImpactReport => ({
  ...publishImpactReport(
    { id: 'impact-1' as ImpactReportId, schoolId: 'school-a' as SchoolId },
    content,
    'ab12cd34ef56aa77',
    now,
  ),
  ...overrides,
});

describe('choosing what an impact report covers', () => {
  it('accepts a finished period of four weeks to a year, trimming the title', () => {
    const result = checkImpactInput(input({ classIds: [classA, classA] }), context);
    expect(result).toEqual({
      ok: true,
      value: {
        title: 'Fall semester',
        during: { from: '2026-08-17', to: '2026-12-18' },
        classIds: [classA],
      },
    });
  });

  it('needs a title', () => {
    expect(errorOf({ title: '  ' })).toEqual({ field: 'title', code: 'required' });
    expect(errorOf({ title: 'x'.repeat(impactLimits.title + 1) })).toEqual({
      field: 'title',
      code: 'too_long',
    });
  });

  it('refuses dates that are not dates', () => {
    expect(errorOf({ from: 'soon' })).toEqual({ field: 'from', code: 'invalid_format' });
    expect(errorOf({ to: '' })?.field).toBe('to');
  });

  it('measures only days that have already happened: the period ends today at the latest', () => {
    expect(errorOf({ to: '2026-12-19' })).toBeNull();
    expect(errorOf({ to: '2026-12-20' })).toEqual({ field: 'to', code: 'not_allowed' });
  });

  it('starts at most two years ago', () => {
    expect(errorOf({ from: '2024-12-19', to: '2025-06-30' })).toBeNull();
    expect(errorOf({ from: '2024-12-18', to: '2025-06-30' })).toEqual({
      field: 'from',
      code: 'not_allowed',
    });
  });

  it('refuses an end before the start, and periods shorter than four weeks or longer than a year', () => {
    expect(errorOf({ from: '2026-12-10', to: '2026-12-01' })).toEqual({
      field: 'to',
      code: 'invalid_order',
    });
    expect(errorOf({ from: '2026-11-22', to: '2026-12-18' })).toEqual({
      field: 'to',
      code: 'too_short',
    });
    expect(errorOf({ from: '2026-11-21', to: '2026-12-18' })).toBeNull();
    expect(errorOf({ from: '2025-12-17', to: '2026-12-18' })).toEqual({
      field: 'to',
      code: 'too_long',
    });
    expect(errorOf({ from: '2025-12-18', to: '2026-12-18' })).toBeNull();
  });

  it("refuses a class that isn't the school's", () => {
    expect(errorOf({ classIds: ['class-z'] })).toEqual({ field: 'classIds', code: 'not_allowed' });
  });
});

describe('the period it is compared with', () => {
  it('is the same number of days just before', () => {
    expect(periodBefore({ from: day('2026-12-01'), to: day('2026-12-28') })).toEqual({
      from: '2026-11-03',
      to: '2026-11-30',
    });
  });
});

describe('teacher control: AI work approved in the period', () => {
  it('counts each approval by kind, in the approvals log order, leaving out kinds with none', () => {
    const period = { from: day('2026-12-01'), to: day('2026-12-31') };
    const events = [
      { action: 'ai_support_plan_approved', day: day('2026-12-02') },
      { action: 'ai_grade_approved', day: day('2026-12-31') },
      { action: 'ai_grade_approved', day: day('2026-12-01') },
      { action: 'ai_grade_approved', day: day('2026-11-30') },
      { action: 'student_record_opened', day: day('2026-12-05') },
    ];
    expect(approvalsByAction(events, period)).toEqual([
      { action: 'ai_grade_approved', approvals: 2 },
      { action: 'ai_support_plan_approved', approvals: 1 },
    ]);
  });
});

describe('pilots in the period', () => {
  const report = (to: string): PilotReport => ({
    before: { from: day('2026-09-01'), to: day('2026-09-30') },
    after: { from: day('2026-10-01'), to: day(to) },
    classes: [],
    measures: [{ kind: 'mastery', target: 60, before: 40, after: 50, change: 10, met: false }],
  });
  const pilot = (id: string, name: string, reportOf: PilotReport | null): Pilot => ({
    id: id as PilotId,
    schoolId: 'school-a' as SchoolId,
    name,
    startDate: day('2026-10-01'),
    endDate: day('2026-12-31'),
    classIds: [],
    goals: [{ kind: 'mastery', target: 60 }],
    lesson: reportOf === null ? null : 'Short quizzes helped.',
    createdAt: now,
    updatedAt: now,
    finishedAt: reportOf === null ? null : now,
    report: reportOf,
  });

  it('lists finished pilots whose measured time ended in the period, oldest first, unsuccessful ones too', () => {
    const period = { from: day('2026-10-01'), to: day('2026-12-18') };
    const found = pilotsInPeriod(
      [
        pilot('p1', 'Later', report('2026-12-18')),
        pilot('p2', 'Earlier', report('2026-11-15')),
        pilot('p3', 'Running', null),
        pilot('p4', 'After', report('2026-12-19')),
      ],
      period,
    );
    expect(found.map((p) => p.name)).toEqual(['Earlier', 'Later']);
    expect(found[0]).toEqual({
      name: 'Earlier',
      startDate: '2026-10-01',
      endDate: '2026-11-15',
      measures: [{ kind: 'mastery', target: 60, before: 40, after: 50, change: 10, met: false }],
      lesson: 'Short quizzes helped.',
    });
  });
});

describe('the fingerprint', () => {
  it('reads the same however the keys were ordered', () => {
    expect(canonicalJson({ b: 1, a: [{ d: null, c: 'x' }], e: undefined })).toBe(
      '{"a":[{"c":"x","d":null}],"b":1}',
    );
  });

  it('seals the id, the time it was published and every number, so any change gives a new text', () => {
    const text = impactFingerprintText(published());
    expect(impactFingerprintText(published())).toBe(text);
    expect(text).toContain('"publishedAt":"2026-12-19T15:00:00.000Z"');
    const changed = published({
      content: { ...content, support: { ...content.support, movedUp: 4 } },
    });
    expect(impactFingerprintText(changed)).not.toBe(text);
    expect(impactFingerprintText(published({ id: 'impact-2' as ImpactReportId }))).not.toBe(text);
  });

  it("leaves out the school's own summary, which is labelled as theirs", () => {
    const text = impactFingerprintText(published());
    expect(impactFingerprintText(published({ summary: 'We grew.' }))).toBe(text);
  });

  it('gives a short report code from its first 12 characters', () => {
    expect(impactCode('ab12cd34ef56aa77')).toBe('AB12-CD34-EF56');
  });
});

describe('a published report', () => {
  it('starts with no summary, out of the totals and not shared', () => {
    expect(published()).toMatchObject({
      publishedAt: now,
      fingerprint: 'ab12cd34ef56aa77',
      summary: null,
      inTotals: false,
      share: null,
    });
  });

  it("keeps the school's summary up to 2,000 characters; blank clears it", () => {
    const later = new Date('2026-12-20T15:00:00Z');
    const saved = setImpactSummary(published(), '  We grew. ', later);
    expect(saved.ok && saved.value.summary).toBe('We grew.');
    expect(saved.ok && saved.value.updatedAt).toEqual(later);
    const cleared = setImpactSummary(published({ summary: 'x' }), ' ', later);
    expect(cleared.ok && cleared.value.summary).toBeNull();
    const long = setImpactSummary(published(), 'x'.repeat(2001), later);
    expect(long.ok ? null : long.error).toEqual({ field: 'summary', code: 'too_long' });
  });

  it('joins or leaves the totals at the school’s choice', () => {
    expect(setImpactInTotals(published(), true, now).inTotals).toBe(true);
    expect(setImpactInTotals(published({ inTotals: true }), false, now).inTotals).toBe(false);
  });

  it('opens from a share link for a year, until the school turns it off', () => {
    const shared = shareImpactReport(published(), 'hash-1', now);
    expect(shared.share).toEqual({
      tokenHash: 'hash-1',
      expiresAt: new Date('2027-12-19T15:00:00Z'),
    });
    expect(isImpactShareOpen(shared, new Date('2027-12-19T14:59:59Z'))).toBe(true);
    expect(isImpactShareOpen(shared, new Date('2027-12-19T15:00:00Z'))).toBe(false);
    const replaced = shareImpactReport(shared, 'hash-2', now);
    expect(replaced.share?.tokenHash).toBe('hash-2');
    const off = stopSharingImpact(shared, now);
    expect(off.share).toBeNull();
    expect(isImpactShareOpen(off, now)).toBe(false);
  });

  it('lists newest first', () => {
    const older = published({ id: 'impact-1' as ImpactReportId });
    const newer = published({
      id: 'impact-2' as ImpactReportId,
      publishedAt: new Date('2026-12-20T15:00:00Z'),
    });
    expect([older, newer].sort(byImpactOrder).map((r) => r.id)).toEqual(['impact-2', 'impact-1']);
  });
});
