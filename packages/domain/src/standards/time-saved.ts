import type { ApprovalAction, AuditEvent } from '../security/audit-event.ts';
import { addDays, type LocalDate } from '../shared/local-date.ts';

/**
 * The stated minutes each approved piece of AI work counts as saving: per approval, or per item
 * the approval counts (questions tagged). Shown to the teacher beside the total, as an estimate.
 */
export const savedMinutes = {
  ai_support_plan_approved: { minutes: 20, per: 'approval' },
  ai_grade_approved: { minutes: 3, per: 'approval' },
  ai_standards_approved: { minutes: 1, per: 'count' },
  prep_approved: { minutes: 30, per: 'approval' },
} as const satisfies Partial<
  Record<ApprovalAction, { readonly minutes: number; readonly per: 'approval' | 'count' }>
>;

export type TimeSavingAction = keyof typeof savedMinutes;

export interface TimeSavedItem {
  readonly action: TimeSavingAction;
  /** Approvals, or items counted (questions tagged). */
  readonly units: number;
  readonly minutesEach: number;
  readonly minutes: number;
}

export interface TimeSaved {
  readonly minutes: number;
  /** Only the kinds of work that were approved, in the order of `savedMinutes`. */
  readonly items: readonly TimeSavedItem[];
}

const counts = (action: string): action is TimeSavingAction => action in savedMinutes;

/** An estimate of the time a teacher's approved AI work saved, by a fixed, stated method. */
export function timeSaved(events: readonly Pick<AuditEvent, 'action' | 'count'>[]): TimeSaved {
  const items = (Object.keys(savedMinutes) as TimeSavingAction[]).flatMap((action) => {
    const rule = savedMinutes[action];
    const units = events
      .filter((event) => event.action === action && counts(event.action))
      .reduce((sum, event) => sum + (rule.per === 'count' ? (event.count ?? 0) : 1), 0);
    return units === 0
      ? []
      : [{ action, units, minutesEach: rule.minutes, minutes: units * rule.minutes }];
  });
  return { minutes: items.reduce((sum, item) => sum + item.minutes, 0), items };
}

/** The Monday of the date's week. */
export function weekStartOf(date: LocalDate): LocalDate {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, -((weekday + 6) % 7));
}
