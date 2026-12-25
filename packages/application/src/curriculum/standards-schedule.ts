import {
  createMapBasis,
  createScheduleMonths,
  mapBasisKey,
  mapStandards,
  ok,
  type MapBasis,
  type Result,
  type StandardInfo,
  type User,
} from '@thp/domain';
import type {
  ClassMapRepository,
  ClassRepository,
  SchoolRepository,
  StandardsScheduleRepository,
} from '@thp/ports';
import { mayManageSchool, type SchoolAccessDeps } from '../admin/school-access.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { schoolBook, type SchoolBookDeps } from '../standards/school-book.ts';
import { has2 } from './curriculum-map.ts';

// The school's schedule: the month each standard is planned for, chosen by whoever runs the
// school. Class maps and the school's map read it to say what is on time and what is behind.

export interface StandardsScheduleDeps extends SchoolAccessDeps, SchoolBookDeps {
  readonly schools: SchoolRepository;
  readonly classes: ClassRepository;
  readonly classMaps: ClassMapRepository;
  readonly standardsSchedules: StandardsScheduleRepository;
}

type Choice = Parameters<typeof createMapBasis>[0];

/** Refuses anyone who does not run the school, and a school without 2.0. */
async function refusal(deps: StandardsScheduleDeps, actor: User) {
  if (!(await mayManageSchool(deps, actor))) return fail('forbidden');
  return (await has2(deps, actor)) ? null : fail('not_found');
}

export interface StandardsScheduleView {
  readonly basis: MapBasis;
  readonly standards: readonly StandardInfo[];
  /** As saved here or in another of the school's schedules; null until the school says it. */
  readonly firstMonth: number | null;
  readonly months: Readonly<Record<string, number>>;
  readonly saved: boolean;
}

/** One list, subject and grade, with every standard and the month it is planned for. */
export class GetStandardsSchedule {
  constructor(private readonly deps: StandardsScheduleDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly choice: Choice;
  }): Promise<Result<StandardsScheduleView, UseCaseError>> {
    const { actor } = input;
    const refused = await refusal(this.deps, actor);
    if (refused !== null) return refused;
    const book = await schoolBook(this.deps, actor.schoolId);
    const basis = createMapBasis(input.choice, book);
    if (!basis.ok) return basis;
    const all = await this.deps.standardsSchedules.listBySchool(actor.schoolId);
    const own = all.find((one) => mapBasisKey(one.basis) === mapBasisKey(basis.value));
    return ok({
      basis: basis.value,
      standards: mapStandards(basis.value, book).map(book.describe),
      firstMonth: (own ?? all[0])?.firstMonth ?? null,
      months: own?.months ?? {},
      saved: own !== undefined,
    });
  }
}

/** Saves a schedule whole; saved without any month, the school has none for that grade. */
export class SaveStandardsSchedule {
  constructor(private readonly deps: StandardsScheduleDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly choice: Choice;
    readonly firstMonth: string;
    readonly months: Readonly<Record<string, string>>;
  }): Promise<Result<{ readonly scheduled: number }, UseCaseError>> {
    const { schoolId } = input.actor;
    const refused = await refusal(this.deps, input.actor);
    if (refused !== null) return refused;
    const book = await schoolBook(this.deps, schoolId);
    const basis = createMapBasis(input.choice, book);
    if (!basis.ok) return basis;
    const chosen = createScheduleMonths(input, mapStandards(basis.value, book));
    if (!chosen.ok) return chosen;
    const scheduled = Object.keys(chosen.value.months).length;
    if (scheduled === 0) await this.deps.standardsSchedules.remove(schoolId, basis.value);
    else {
      await this.deps.standardsSchedules.save({ schoolId, basis: basis.value, ...chosen.value });
    }
    return ok({ scheduled });
  }
}

export interface StandardsScheduleSummary {
  readonly basis: MapBasis;
  readonly classes: number;
  readonly standards: number;
  readonly scheduled: number;
}

/** What the school's classes follow or it already scheduled, and how much of each has a month. */
export class ListStandardsSchedules {
  constructor(private readonly deps: StandardsScheduleDeps) {}

  async execute({
    actor,
  }: {
    readonly actor: User;
  }): Promise<Result<readonly StandardsScheduleSummary[], UseCaseError>> {
    const refused = await refusal(this.deps, actor);
    if (refused !== null) return refused;
    const [classes, records, schedules, book] = await Promise.all([
      this.deps.classes.listBySchool(actor.schoolId),
      this.deps.classMaps.listBySchool(actor.schoolId),
      this.deps.standardsSchedules.listBySchool(actor.schoolId),
      schoolBook(this.deps, actor.schoolId),
    ]);
    const real = new Set(classes.filter((cls) => !cls.sample).map((cls) => cls.id));
    const followed = records.filter(({ classId }) => real.has(classId));
    const bases = new Map(
      [...followed, ...schedules].map(({ basis }) => [mapBasisKey(basis), basis] as const),
    );
    return ok(
      [...bases].map(([key, basis]) => {
        const codes = mapStandards(basis, book);
        const months = schedules.find((one) => mapBasisKey(one.basis) === key)?.months ?? {};
        return {
          basis,
          classes: followed.filter((record) => mapBasisKey(record.basis) === key).length,
          standards: codes.length,
          scheduled: codes.filter((code) => months[code] !== undefined).length,
        };
      }),
    );
  }
}
