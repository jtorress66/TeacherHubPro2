import type { PilotGoalKind } from '../pilots/pilot.ts';
import { supportOutcomes, type SupportOutcome } from '../standards/support-plan.ts';
import type { ImpactReport } from './impact-report.ts';

/** The measures whose direction the totals count. */
export const impactChangeKinds = [
  'mastery',
  'completion',
  'attendance',
] as const satisfies readonly PilotGoalKind[];
export type ImpactChangeKind = (typeof impactChangeKinds)[number];

export interface ImpactDirections {
  readonly rose: number;
  readonly fell: number;
  readonly held: number;
}

/**
 * TeacherHubPro's overall totals, from the reports whose schools agreed to be counted, without
 * their names. Sums of counts only: schools' percentages are never averaged together; each
 * measure says in how many reports it rose, fell or held.
 */
export interface ImpactTotals {
  readonly reports: number;
  readonly schools: number;
  readonly plans: Readonly<Record<SupportOutcome, number>> & {
    readonly approved: number;
    readonly notRecorded: number;
  };
  /** Students compared before and after a plan, from reports with enough students to show it. */
  readonly students: { readonly compared: number; readonly movedUp: number };
  readonly aiApprovals: number;
  /** The estimate, to one decimal. */
  readonly hoursSaved: number;
  readonly changes: Readonly<Record<ImpactChangeKind, ImpactDirections>>;
}

export function impactTotals(reports: readonly ImpactReport[]): ImpactTotals {
  const counted = reports.filter((r) => r.inTotals);
  const outcomes = Object.fromEntries(supportOutcomes.map((o) => [o, 0])) as Record<
    SupportOutcome,
    number
  >;
  let approved = 0;
  let compared = 0;
  let movedUp = 0;
  let aiApprovals = 0;
  let minutes = 0;
  const changes = Object.fromEntries(
    impactChangeKinds.map((kind) => [kind, { rose: 0, fell: 0, held: 0 }]),
  ) as Record<ImpactChangeKind, { rose: number; fell: number; held: number }>;
  for (const { content } of counted) {
    const { support } = content;
    approved += support.approved;
    for (const outcome of supportOutcomes) outcomes[outcome] += support.outcomes[outcome];
    if (support.movedUp !== null) {
      compared += support.compared;
      movedUp += support.movedUp;
    }
    aiApprovals += content.approvals.reduce((sum, a) => sum + a.approvals, 0);
    minutes += content.timeSaved.minutes;
    for (const m of content.measures) {
      if (!(impactChangeKinds as readonly string[]).includes(m.kind) || m.change === null) continue;
      const way = changes[m.kind as ImpactChangeKind];
      if (m.change > 0) way.rose += 1;
      else if (m.change < 0) way.fell += 1;
      else way.held += 1;
    }
  }
  const recorded = supportOutcomes.reduce((sum, o) => sum + outcomes[o], 0);
  return {
    reports: counted.length,
    schools: new Set(counted.map((r) => r.schoolId)).size,
    plans: { approved, ...outcomes, notRecorded: approved - recorded },
    students: { compared, movedUp },
    aiApprovals,
    hoursSaved: Math.round(minutes / 6) / 10,
    changes,
  };
}
