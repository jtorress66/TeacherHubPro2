import {
  classMap,
  createMapBasis,
  localDateIn,
  ok,
  schoolMaps,
  type Class,
  type ClassId,
  type ClassMap,
  type ClassMapRecord,
  type MapBasis,
  type Result,
  type SchoolMap,
  type StandardsBook,
  type User,
} from '@thp/domain';
import type { ClassMapRepository, Clock, SchoolRepository } from '@thp/ports';
import { mayViewSchool, type SchoolAccessDeps } from '../admin/school-access.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { loadCoverage, type StandardsCoverageDeps } from '../gradebook/standards-coverage.ts';
import { schoolBook } from '../standards/school-book.ts';

// The curriculum map: every standard of a class's grade, planned, taught, tested and learned. No
// AI and no student data: counts from plans and confirmed results, and the teacher's own marks.

export interface ClassMapDeps extends StandardsCoverageDeps {
  readonly schools: SchoolRepository;
  readonly classMaps: ClassMapRepository;
}

interface ClassRef {
  readonly actor: User;
  readonly classId: ClassId;
}

const has2 = async (deps: Pick<ClassMapDeps, 'schools'>, actor: User): Promise<boolean> =>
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
  book: StandardsBook,
): Promise<ClassMap> =>
  classMap({
    ...(await loadCoverage(deps, cls)),
    basis: record.basis,
    taught: record.taught,
    book,
  });

export interface ClassMapView {
  readonly cls: Class;
  /** Null until the teacher chooses what the map follows. */
  readonly chosen: { readonly basis: MapBasis; readonly map: ClassMap } | null;
}

export class GetClassMap {
  constructor(private readonly deps: ClassMapDeps) {}

  async execute(input: ClassRef): Promise<Result<ClassMapView, UseCaseError>> {
    const cls = await mappedClass(this.deps, input);
    if (!cls.ok) return cls;
    const { schoolId, id } = cls.value;
    const record = await this.deps.classMaps.find(schoolId, id);
    if (record === null) return ok({ cls: cls.value, chosen: null });
    const book = await schoolBook(this.deps, schoolId);
    const map = await mapFor(this.deps, cls.value, record, book);
    return ok({ cls: cls.value, chosen: { basis: record.basis, map } });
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
  constructor(private readonly deps: ClassMapDeps & { readonly clock: Clock }) {}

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
    const { rows } = classMap({
      basis: record.basis,
      book: await schoolBook(this.deps, schoolId),
      taught: [],
      plannedWeeks: [],
      assignments: [],
      grades: [],
      studentIds: [],
    });
    if (!rows.some(({ standard }) => standard.code === input.code)) return fail('not_found');
    await this.deps.classMaps.markTaught(schoolId, id, {
      code: input.code,
      taughtOn: localDateIn(this.deps.clock.now(), input.timeZone),
    });
    return ok(undefined);
  }
}

export interface SchoolMapsView {
  readonly maps: readonly SchoolMap[];
  /** Active classes whose teacher has not chosen a map yet. */
  readonly withoutMap: number;
}

/** The school's maps, for whoever manages it and its principal. Counts of classes only. */
export class GetSchoolMaps {
  constructor(private readonly deps: ClassMapDeps & SchoolAccessDeps) {}

  async execute({
    actor,
  }: {
    readonly actor: User;
  }): Promise<Result<SchoolMapsView, UseCaseError>> {
    if (!(await mayViewSchool(this.deps, actor))) return fail('forbidden');
    if (!(await has2(this.deps, actor))) return fail('not_found');
    const [classes, records, book] = await Promise.all([
      this.deps.classes.listBySchool(actor.schoolId),
      this.deps.classMaps.listBySchool(actor.schoolId),
      schoolBook(this.deps, actor.schoolId),
    ]);
    // The made-up class a new teacher starts with is not the school's teaching.
    const real = classes.filter((cls) => !cls.sample);
    const mapped = await Promise.all(
      real.flatMap((cls) => {
        const record = records.find(({ classId }) => classId === cls.id);
        if (record === undefined) return [];
        return [
          mapFor(this.deps, cls, record, book).then((map) => ({
            classId: cls.id,
            basis: record.basis,
            map,
          })),
        ];
      }),
    );
    return ok({ maps: schoolMaps(mapped), withoutMap: real.length - mapped.length });
  }
}
