import { hasAccess, ok, type Result, type SchoolId } from '@thp/domain';
import type { Clock, SubscriptionRepository, UserRepository } from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { findSchoolSubscription } from './school-subscription.ts';

export interface SchoolAccessDeps {
  readonly subscriptions: SubscriptionRepository;
  readonly users: UserRepository;
  readonly clock: Clock;
}

/**
 * Whether the school's trial or plan is running, so its student links, family portals, live games
 * and calendar feeds work. Once it ends they all stop until the school pays; nothing is deleted.
 * The platform owners' own school (one with a super admin) always works, as they do.
 */
export async function schoolIsOpen(deps: SchoolAccessDeps, schoolId: SchoolId): Promise<boolean> {
  const subscription = await findSchoolSubscription(deps.subscriptions, schoolId);
  if (subscription !== null && hasAccess(subscription, deps.clock.now())) return true;
  const people = await deps.users.listBySchool(schoolId);
  return people.some((person) => person.role === 'super_admin');
}

/** The same, as a result: `plan_ended` when the school's trial or plan has ended. */
export async function requireOpenSchool(
  deps: SchoolAccessDeps,
  schoolId: SchoolId,
): Promise<Result<true, UseCaseError>> {
  return (await schoolIsOpen(deps, schoolId)) ? ok(true) : fail('plan_ended');
}
