import { canManageSchool, viewsSchool, type User } from '@thp/domain';
import type { SubscriptionRepository } from '@thp/ports';
import { findSchoolSubscription } from '../accounts/school-subscription.ts';

export interface SchoolAccessDeps {
  readonly subscriptions: SubscriptionRepository;
}

/** Whether the actor runs or owns their school (its admins, and the owner of its plan). */
export async function mayManageSchool(deps: SchoolAccessDeps, actor: User): Promise<boolean> {
  const subscription = await findSchoolSubscription(deps.subscriptions, actor.schoolId);
  return canManageSchool(actor, subscription);
}

/**
 * Whether the actor may view their school's leadership pages (learning dashboard, privacy
 * center): whoever manages it, and its principal, who only views.
 */
export async function mayViewSchool(deps: SchoolAccessDeps, actor: User): Promise<boolean> {
  return viewsSchool(actor, actor.schoolId) || (await mayManageSchool(deps, actor));
}
