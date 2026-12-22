import { addDays, compareDates, type LocalDate } from '../shared/local-date.ts';
import { materialSupportAreas, type MaterialSupportArea } from './material-supports.ts';
import { areasSeen, type Observation } from './observation.ts';
import type { StudentSupport } from './student-profile.ts';
import { supportsByArea } from './student-tools.ts';

// Fixed rules on what one teacher logged about one student. They count days, never guess a cause,
// and always give the teacher the reason. They only suggest; the teacher decides.

/** Seen on this many days, over this long, before a suggestion. */
export const patternRules = {
  trySupports: { days: 3, spanDays: 14 },
  talkToSpecialist: { days: 6, spanDays: 42 },
} as const;

/** Older entries stay in the log but make no suggestion. */
const recentDays = 182;
const chartWeeks = 12;

export type PatternSuggestion = 'try_supports' | 'talk_to_specialist';

export interface ObservationPattern {
  readonly area: MaterialSupportArea;
  /** Different days it was seen, in the last 6 months. */
  readonly days: number;
  readonly firstSeen: LocalDate;
  readonly lastSeen: LocalDate;
  /** Days seen in each of the last 12 weeks, oldest first; the last one ends today. */
  readonly weeks: readonly { readonly from: LocalDate; readonly days: number }[];
  readonly suggestion: PatternSuggestion | null;
  /** The area's supports the student does not have yet. */
  readonly toTry: readonly StudentSupport[];
}

const within = (date: LocalDate, from: LocalDate, to: LocalDate): boolean =>
  compareDates(date, from) >= 0 && compareDates(date, to) <= 0;

function weeksOf(days: readonly LocalDate[], today: LocalDate): ObservationPattern['weeks'] {
  return Array.from({ length: chartWeeks }, (_, index) => {
    const to = addDays(today, -7 * (chartWeeks - 1 - index));
    const from = addDays(to, -6);
    return { from, days: days.filter((day) => within(day, from, to)).length };
  });
}

/** What the student's teacher saw in each area, most often seen first, with any suggestion. */
export function observationPatterns(
  observations: readonly Observation[],
  supports: readonly StudentSupport[],
  today: LocalDate,
): readonly ObservationPattern[] {
  const recent = observations.filter((o) => within(o.seenOn, addDays(today, -recentDays), today));
  const patterns = materialSupportAreas.flatMap((area): ObservationPattern[] => {
    const seen = recent.filter((o) => areasSeen(o).includes(area));
    const days = [...new Set(seen.map((o) => o.seenOn))].sort(compareDates);
    const [firstSeen, lastSeen] = [days[0], days.at(-1)];
    if (firstSeen === undefined || lastSeen === undefined) return [];
    const reaches = (rule: { readonly days: number; readonly spanDays: number }) =>
      days.length >= rule.days && compareDates(addDays(firstSeen, rule.spanDays), lastSeen) <= 0;
    const triedInVain = seen.some(
      (o) => o.tried !== null && (o.helped === 'some' || o.helped === 'no'),
    );
    return [
      {
        area,
        days: days.length,
        firstSeen,
        lastSeen,
        weeks: weeksOf(days, today),
        suggestion:
          reaches(patternRules.talkToSpecialist) && triedInVain
            ? 'talk_to_specialist'
            : reaches(patternRules.trySupports)
              ? 'try_supports'
              : null,
        toTry: (supportsByArea().find((group) => group.area === area)?.supports ?? []).filter(
          (support) => !supports.includes(support),
        ),
      },
    ];
  });
  return patterns.sort((a, b) => b.days - a.days);
}

export interface TriedCount {
  readonly support: StudentSupport;
  readonly times: number;
}

/** How often each support tried helped (fully or a little) and how often it did not. */
export function triedResults(observations: readonly Observation[]): {
  readonly helped: readonly TriedCount[];
  readonly didNot: readonly TriedCount[];
} {
  const count = (matches: (o: Observation) => boolean): TriedCount[] => {
    const times = new Map<StudentSupport, number>();
    for (const o of observations) {
      if (o.tried !== null && matches(o)) times.set(o.tried, (times.get(o.tried) ?? 0) + 1);
    }
    return [...times]
      .map(([support, n]) => ({ support, times: n }))
      .sort((a, b) => b.times - a.times);
  };
  return {
    helped: count((o) => o.helped === 'yes' || o.helped === 'some'),
    didNot: count((o) => o.helped === 'no'),
  };
}
