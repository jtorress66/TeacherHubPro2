import {
  classMap,
  createMapBasis,
  earlierSkills,
  localDateIn,
  mapBasisKey,
  mapStandards,
  ok,
  schoolMaps,
  type Class,
  type ClassId,
  type ClassMap,
  type ClassMapRecord,
  type LocalDate,
  type MapBasis,
  type Result,
  type SchoolMap,
  type StandardsBook,
  type StandardsSchedule,
  type User,
} from '@thp/domain';
import type {
  ClassMapRepository,
  Clock,
  SchoolRepository,
  StandardsScheduleRepository,
} from '@thp/ports';
import { mayManageSchool, mayViewSchool, type SchoolAccessDeps } from '../admin/school-access.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { loadCoverage, type StandardsCoverageDeps } from '../gradebook/standards-coverage.ts';
import { schoolBook } from '../standards/school-book.ts';

// The curriculum map: every standard of a class's grade, planned, taught, tested and learned. No
// AI and no student data: counts from plans and confirmed results, and the teacher's own marks.

export interface ClassMapDeps extends StandardsCoverageDeps {
  readonly schools: SchoolRepository;
  readonly classMaps: ClassMapRepository;
  readonly standardsSchedules: StandardsScheduleRepository;
  readonly clock: Clock;
}

interface ClassRef {
  readonly actor: User;
  readonly classId: ClassId;
}

/** Whether the actor's school has 2.0, which the curriculum map is part of. */
export const has2 = async (deps: Pick<ClassMapDeps, 'schools'>, actor: User): Promise<boolean> =>
  (await deps.schools.findById(actor.schoolId))?.preview === true;

/** A class the actor manages, in a school with 2.0 on. */
async function mappedClass(
  deps: ClassMapDeps,
  { actor, classId }: ClassRef,
): Promise<Result<Class, UseCaseError>> {
  const cls = await findManagedClass(deps.classes, actor, classId);
  if (!cls.ok) return cls;
  return (await has2(deps, actor)) ? cls : fail('not_found');
}

const mapFor = async (
  deps: ClassMapDeps,
  cls: Class,
  record: ClassMapRecord,
  on: {
    readonly book: StandardsBook;
    readonly today: LocalDate;
    readonly schedule: StandardsSchedule | null;
  },
): Promise<ClassMap> =>
  classMap({
    ...(await loadCoverage(deps, cls)),
    basis: record.basis,
    taught: record.taught,
    reviews: record.reviews,
    ...on,
  });

export interface ClassMapView {
  readonly cls: Class;
  /** Null until the teacher chooses what the map follows. */
  readonly chosen: { readonly basis: MapBasis; readonly map: ClassMap } | null;
  /** The actor may set the school's schedule themselves, so the page offers it. */
  readonly maySchedule: boolean;
}

export class GetClassMap {
  constructor(private readonly deps: ClassMapDeps & SchoolAccessDeps) {}

  async execute(
    input: ClassRef & { readonly timeZone: string },
  ): Promise<Result<ClassMapView, UseCaseError>> {
    const cls = await mappedClass(this.deps, input);
    if (!cls.ok) return cls;
    const { schoolId, id } = cls.value;
    const [record, maySchedule] = await Promise.all([
      this.deps.classMaps.find(schoolId, id),
      mayManageSchool(this.deps, input.actor),
    ]);
    if (record === null) return ok({ cls: cls.value, chosen: null, maySchedule });
    const [book, schedule] = await Promise.all([
      schoolBook(this.deps, schoolId),
      this.deps.standardsSchedules.find(schoolId, record.basis),
    ]);
    const today = localDateIn(this.deps.clock.now(), input.timeZone);
    const map = await mapFor(this.deps, cls.value, record, { book, today, schedule });
    return ok({ cls: cls.value, chosen: { basis: record.basis, map }, maySchedule });
  }
}

/** Chooses the list, subject, grade and course a class's map follows. */
export class ChooseClassMap {
  constructor(private readonly deps: ClassMapDeps) {}

  async execute(
    input: ClassRef & { readonly choice: Parameters<typeof createMapBasis>[0] },
  ): Promise<Result<MapBasis, UseCaseError>> {
    const cls = await mappedClass(this.deps, input);
    if (!cls.ok) return cls;
    const { schoolId, id } = cls.value;
    const basis = createMapBasis(input.choice, await schoolBook(this.deps, schoolId));
    if (!basis.ok) return basis;
    await this.deps.classMaps.setBasis(schoolId, id, basis.value);
    return basis;
  }
}

/** The teacher says a standard on the map was taught (today), or takes it back. */
export class MarkStandardTaught {
  constructor(private readonly deps: ClassMapDeps) {}

  async execute(
    input: ClassRef & {
      readonly code: string;
      readonly taught: boolean;
      readonly timeZone: string;
    },
  ): Promise<Result<void, UseCaseError>> {
    const cls = await mappedClass(this.deps, input);
    if (!cls.ok) return cls;
    const { schoolId, id } = cls.value;
    const record = await this.deps.classMaps.find(schoolId, id);
    if (record === null) return fail('not_found');
    if (!input.taught) {
      await this.deps.classMaps.unmarkTaught(schoolId, id, input.code);
      return ok(undefined);
    }
    const listed = mapStandards(record.basis, await schoolBook(this.deps, schoolId));
    if (!listed.includes(input.code)) return fail('not_found');
    await this.deps.classMaps.markTaught(schoolId, id, {
      code: input.code,
      taughtOn: localDateIn(this.deps.clock.now(), input.timeZone),
    });
    return ok(undefined);
  }
}

/** The teacher chooses an earlier standard to review before one on the map, or takes it back. */
export class ChooseEarlierSkill {
  constructor(private readonly deps: ClassMapDeps) {}

  async execute(
    input: ClassRef & {
      readonly code: string;
      readonly earlier: string;
      readonly chosen: boolean;
    },
  ): Promise<Result<void, UseCaseError>> {
    const cls = await mappedClass(this.deps, input);
    if (!cls.ok) return cls;
    const { schoolId, id } = cls.value;
    const { code, earlier } = input;
    if (!input.chosen) {
      await this.deps.classMaps.removeReview(schoolId, id, { code, earlier });
      return ok(undefined);
    }
    const record = await this.deps.classMaps.find(schoolId, id);
    if (record === null) return fail('not_found');
    const book = await schoolBook(this.deps, schoolId);
    if (!mapStandards(record.basis, book).includes(code)) return fail('not_found');
    const suggested = earlierSkills(code, record.basis, book);
    if (!suggested.some((standard) => standard.code === earlier)) return fail('not_found');
    await this.deps.classMaps.addReview(schoolId, id, { code, earlier });
    return ok(undefined);
  }
}

export interface SchoolMapsView {
  readonly maps: readonly SchoolMap[];
  /** Active classes whose teacher has not chosen a map yet. */
  readonly withoutMap: number;
  /** The actor may set the school's schedule; a principal only sees it. */
  readonly maySchedule: boolean;
}

/** The school's maps, for whoever manages it and its principal. Counts of classes only. */
export class GetSchoolMaps {
  constructor(private readonly deps: ClassMapDeps & SchoolAccessDeps) {}

  async execute({
    actor,
    timeZone,
  }: {
    readonly actor: User;
    readonly timeZone: string;
  }): Promise<Result<SchoolMapsView, UseCaseError>> {
    if (!(await mayViewSchool(this.deps, actor))) return fail('forbidden');
    if (!(await has2(this.deps, actor))) return fail('not_found');
    const [classes, records, book, schedules, maySchedule] = await Promise.all([
      this.deps.classes.listBySchool(actor.schoolId),
      this.deps.classMaps.listBySchool(actor.schoolId),
      schoolBook(this.deps, actor.schoolId),
      this.deps.standardsSchedules.listBySchool(actor.schoolId),
      mayManageSchool(this.deps, actor),
    ]);
    const today = localDateIn(this.deps.clock.now(), timeZone);
    const scheduleOf = new Map(schedules.map((one) => [mapBasisKey(one.basis), one]));
    // The made-up class a new teacher starts with is not the school's teaching.
    const real = classes.filter((cls) => !cls.sample);
    const mapped = await Promise.all(
      real.flatMap((cls) => {
        const record = records.find(({ classId }) => classId === cls.id);
        if (record === undefined) return [];
        const schedule = scheduleOf.get(mapBasisKey(record.basis)) ?? null;
        return [
          mapFor(this.deps, cls, record, { book, today, schedule }).then((map) => ({
            classId: cls.id,
            basis: record.basis,
            map,
          })),
        ];
      }),
    );
    return ok({
      maps: schoolMaps(mapped),
      withoutMap: real.length - mapped.length,
      maySchedule,
    });
  }
}
