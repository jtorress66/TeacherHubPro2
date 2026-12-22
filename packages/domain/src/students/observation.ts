import { namesACondition } from '../assignments/assignment-version.ts';
import type { ObservationId, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import { addDays, compareDates, parseLocalDate, type LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, type ValidationError } from '../shared/validation.ts';
import { materialSupportAreas, type MaterialSupportArea } from './material-supports.ts';
import { studentSupports, type StudentSupport } from './student-profile.ts';

/**
 * What a teacher may see a student do, by area: things anyone in the room could see, never a
 * condition, a cause or a judgement of the child.
 */
const catalogue = {
  reading: ['loses_place', 'guesses_words', 'reads_slowly', 'avoids_reading', 'retells_little'],
  writing: ['hard_to_read', 'writes_little', 'says_more', 'spells_differently', 'copies_slowly'],
  math: ['number_facts', 'lines_up_numbers', 'mixes_signs', 'story_problems', 'counts_fingers'],
  attention: ['starts_late', 'loses_materials', 'leaves_unfinished', 'drifts_off', 'moves_a_lot'],
  language: ['needs_repeats', 'searches_words', 'misses_spoken', 'short_answers', 'needs_pictures'],
  memory: ['forgets_steps', 'forgets_yesterday', 'needs_more_time', 'loses_thread', 'one_step'],
} as const satisfies Readonly<Record<MaterialSupportArea, readonly string[]>>;

export type Sighting = (typeof catalogue)[MaterialSupportArea][number];

export const sightingsByArea = (): readonly {
  readonly area: MaterialSupportArea;
  readonly sightings: readonly Sighting[];
}[] => materialSupportAreas.map((area) => ({ area, sightings: catalogue[area] }));

export const sightings: readonly Sighting[] = materialSupportAreas.flatMap(
  (area): readonly Sighting[] => catalogue[area],
);

export const sightingArea = Object.fromEntries(
  sightingsByArea().flatMap((group) => group.sightings.map((sighting) => [sighting, group.area])),
) as Readonly<Record<Sighting, MaterialSupportArea>>;

export const observationSettings = ['whole_class', 'small_group', 'independent', 'test'] as const;
export type ObservationSetting = (typeof observationSettings)[number];

export const helpedAnswers = ['yes', 'some', 'no'] as const;
export type HelpedAnswer = (typeof helpedAnswers)[number];

export const maxObservationDetail = 500;
/** An entry is about a day in the last year. */
const oldestDays = 365;

/** One thing a teacher saw, on one day. Only the teacher who wrote it ever sees it. */
export interface Observation {
  readonly id: ObservationId;
  readonly schoolId: SchoolId;
  readonly studentId: StudentId;
  readonly authorId: UserId;
  readonly seenOn: LocalDate;
  readonly sightings: readonly Sighting[];
  readonly setting: ObservationSetting | null;
  readonly detail: string | null;
  /** The support the teacher tried, and whether it helped (null: not known yet). */
  readonly tried: StudentSupport | null;
  readonly helped: HelpedAnswer | null;
  readonly writtenAt: Date;
}

export interface ObservationInput {
  readonly seenOn: string;
  readonly sightings: readonly string[];
  readonly setting?: string | null;
  readonly detail?: string | null;
  readonly tried?: string | null;
  readonly helped?: string | null;
}

/** One of a fixed list, or null when left empty; anything else is refused. */
function choice<T extends string>(
  field: string,
  value: string | null | undefined,
  allowed: readonly T[],
): Result<T | null, ValidationError> {
  if (value === undefined || value === null || value === '') return ok(null);
  const found = allowed.find((one) => one === value);
  return found === undefined ? invalid(field, 'not_allowed') : ok(found);
}

export function createObservation(
  facts: Pick<Observation, 'id' | 'schoolId' | 'studentId' | 'authorId' | 'writtenAt'>,
  input: ObservationInput,
  today: LocalDate,
): Result<Observation, ValidationError> {
  const seenOn = parseLocalDate('seenOn', input.seenOn);
  if (!seenOn.ok) return seenOn;
  const tooEarly = compareDates(seenOn.value, addDays(today, -oldestDays)) < 0;
  if (tooEarly || compareDates(seenOn.value, today) > 0) return invalid('seenOn', 'not_allowed');
  if (input.sightings.length === 0) return invalid('sightings', 'required');
  const known = sightings.filter((sighting) => input.sightings.includes(sighting));
  if (known.length !== new Set(input.sightings).size) return invalid('sightings', 'not_allowed');
  const setting = choice('setting', input.setting, observationSettings);
  if (!setting.ok) return setting;
  const tried = choice('tried', input.tried, studentSupports);
  if (!tried.ok) return tried;
  const helped = choice('helped', input.helped, helpedAnswers);
  if (!helped.ok) return helped;
  if (helped.value !== null && tried.value === null) return invalid('tried', 'required');
  const detail = optionalText('detail', input.detail, maxObservationDetail);
  if (!detail.ok) return detail;
  if (detail.value !== null && namesACondition(detail.value)) {
    return invalid('detail', 'names_a_condition');
  }
  return ok({
    ...facts,
    seenOn: seenOn.value,
    sightings: known,
    setting: setting.value,
    detail: detail.value,
    tried: tried.value,
    helped: helped.value,
  });
}

/** The areas an entry is about, in the catalogue's order. */
export const areasSeen = (
  observation: Pick<Observation, 'sightings'>,
): readonly MaterialSupportArea[] =>
  materialSupportAreas.filter((area) =>
    observation.sightings.some((sighting) => sightingArea[sighting] === area),
  );
