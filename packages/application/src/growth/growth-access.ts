import { ok, type Result, type SchoolId, type User, type UserId } from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  SampleSchoolRepository,
  SchoolRepository,
  StudentRepository,
  SubscriptionRepository,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';

export const coachJobKind = 'growth.coach';
export const reviewJobKind = 'growth.review';

export interface AiAccessDeps {
  readonly subscriptions: SubscriptionRepository;
  readonly schools: SchoolRepository;
  readonly sampleSchools: SampleSchoolRepository;
  readonly clock: Clock;
}

/**
 * The growth coach is private: a row is found only for the teacher who wrote it. Colleagues,
 * school admins and other schools get not_found, as if it did not exist.
 */
export function owned<T extends { readonly ownerId: UserId }>(
  row: T | null,
  actor: Pick<User, 'id'>,
): Result<T, UseCaseError> {
  return row !== null && row.ownerId === actor.id ? ok(row) : fail('not_found');
}

/**
 * Every student in the school (archived classes included), so any name a teacher types can be
 * taken out before their words go to the AI.
 */
export async function schoolRoster(
  deps: { readonly classes: ClassRepository; readonly students: StudentRepository },
  schoolId: SchoolId,
): Promise<readonly { readonly firstName: string; readonly lastName: string }[]> {
  const classes = await deps.classes.listBySchool(schoolId, { includeArchived: true });
  const rosters = await Promise.all(
    classes.map((cls) => deps.students.listByClass(schoolId, cls.id)),
  );
  return rosters.flat();
}
