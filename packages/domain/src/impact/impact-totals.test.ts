import { describe, expect, it } from 'vitest';
import type { PilotMeasure } from '../pilots/pilot.ts';
import type { ImpactReportId, SchoolId } from '../shared/ids.ts';
import type { LocalDate } from '../shared/local-date.ts';
import type { ImpactContent, ImpactReport } from './impact-report.ts';
import { impactTotals } from './impact-totals.ts';

const day = (iso: string) => iso as LocalDate;
const now = new Date('2026-12-19T15:00:00Z');

const measure = (
  kind: PilotMeasure['kind'],
  before: number | null,
  after: number | null,
): PilotMeasure => ({
  kind,
  target: null,
  before,
  after,
  change: before === null || after === null ? null : after - before,
  met: null,
});

const content = (overrides: Partial<ImpactContent> = {}): ImpactContent => ({
  schoolName: 'Escuela Luna',
  title: 'Fall',
  before: { from: day('2026-04-15'), to: day('2026-08-16') },
  during: { from: day('2026-08-17'), to: day('2026-12-18') },
  everyClass: true,
  classes: [],
  measures: [
    measure('mastery', 40, 55),
    measure('completion', 90, 85),
    measure('attendance', 93, 93),
    measure('support', 1, 2),
    measure('time_saved', 1, 3.5),
  ],
  support: {
    approved: 4,
    checked: 3,
    outcomes: { worked: 2, partly: 1, not_worked: 0 },
    compared: 6,
    movedUp: 3,
    averageChange: 12,
  },
  approvals: [
    { action: 'ai_grade_approved', approvals: 12 },
    { action: 'prep_approved', approvals: 2 },
  ],
  timeSaved: { minutes: 210, items: [] },
  pilots: [],
  ...overrides,
});

const report = (id: string, school: string, overrides: Partial<ImpactReport> = {}) =>
  ({
    id: id as ImpactReportId,
    schoolId: school as SchoolId,
    content: content(),
    publishedAt: now,
    fingerprint: 'f',
    summary: null,
    inTotals: true,
    share: null,
    updatedAt: now,
    ...overrides,
  }) satisfies ImpactReport;

describe('the platform totals', () => {
  it('count only the reports whose school agreed', () => {
    const totals = impactTotals([report('r1', 's1'), report('r2', 's2', { inTotals: false })]);
    expect(totals.reports).toBe(1);
    expect(totals.schools).toBe(1);
  });

  it('add up support plans with every outcome, the unsuccessful and unrecorded too', () => {
    const second = report('r2', 's1', {
      content: content({
        support: {
          approved: 3,
          checked: 1,
          outcomes: { worked: 0, partly: 0, not_worked: 2 },
          compared: 2,
          movedUp: null,
          averageChange: null,
        },
      }),
    });
    const totals = impactTotals([report('r1', 's1'), second]);
    expect(totals.schools).toBe(1);
    expect(totals.plans).toEqual({
      approved: 7,
      worked: 2,
      partly: 1,
      not_worked: 2,
      notRecorded: 2,
    });
    // A report with too few students compared to show "moved up" adds nothing to either count.
    expect(totals.students).toEqual({ compared: 6, movedUp: 3 });
  });

  it('add up AI approvals and the estimated hours saved', () => {
    const totals = impactTotals([report('r1', 's1'), report('r2', 's2')]);
    expect(totals.aiApprovals).toBe(28);
    expect(totals.hoursSaved).toBe(7);
  });

  it('count, for each measure, the reports where it rose, fell or held, never averaging schools', () => {
    const fell = report('r2', 's2', {
      content: content({
        measures: [
          measure('mastery', 50, 45),
          measure('completion', null, 80),
          measure('attendance', 90, 94),
        ],
      }),
    });
    expect(impactTotals([report('r1', 's1'), fell]).changes).toEqual({
      mastery: { rose: 1, fell: 1, held: 0 },
      completion: { rose: 0, fell: 1, held: 0 },
      attendance: { rose: 1, fell: 0, held: 1 },
    });
  });

  it('are all zero with no reports', () => {
    expect(impactTotals([])).toEqual({
      reports: 0,
      schools: 0,
      plans: { approved: 0, worked: 0, partly: 0, not_worked: 0, notRecorded: 0 },
      students: { compared: 0, movedUp: 0 },
      aiApprovals: 0,
      hoursSaved: 0,
      changes: {
        mastery: { rose: 0, fell: 0, held: 0 },
        completion: { rose: 0, fell: 0, held: 0 },
        attendance: { rose: 0, fell: 0, held: 0 },
      },
    });
  });
});
