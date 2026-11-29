import {
  accessFor,
  hasConfirmedEmail,
  ok,
  sampleAiTries,
  type Result,
  type User,
} from '@thp/domain';
import type {
  Clock,
  SampleSchoolRepository,
  SchoolRepository,
  SubscriptionRepository,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { findSchoolSubscription } from './school-subscription.ts';

type Actor = Pick<User, 'role' | 'schoolId' | 'emailConfirmedAt'>;

/**
 * Paid features need a confirmed email and the school's active trial or plan; super admins always
 * have access. Read-aloud uses this alone: listening is not drafting.
 */
export async function checkPaidAccess(
  deps: { readonly subscriptions: SubscriptionRepository; readonly clock: Clock },
  actor: Actor,
): Promise<Result<true, UseCaseError>> {
  if (!hasConfirmedEmail(actor)) return fail('email_unconfirmed');
  const subscription =
    actor.role === 'super_admin'
      ? null
      : await findSchoolSubscription(deps.subscriptions, actor.schoolId);
  return accessFor(actor, subscription, deps.clock.now()).hasAccess
    ? ok(true)
    : fail('subscription_required');
}

/**
 * AI drafting: paid access, and the school has not turned AI off. The switch applies to everyone in
 * the school, super admins included, as the School overview promises. A sample school also spends
 * `tries` of its few AI tries, and is refused once they would run out.
 */
export async function checkAiAccess(
  deps: {
    readonly subscriptions: SubscriptionRepository;
    readonly schools: SchoolRepository;
    readonly clock: Clock;
    readonly sampleSchools: SampleSchoolRepository;
  },
  actor: Actor,
  tries = 1,
): Promise<Result<true, UseCaseError>> {
  const paid = await checkPaidAccess(deps, actor);
  if (!paid.ok) return paid;
  const school = await deps.schools.findById(actor.schoolId);
  if (school !== null && !school.features.ai) return fail('ai_off_for_school');
  const sample = await deps.sampleSchools.find(actor.schoolId);
  if (sample === null) return paid;
  return (await deps.sampleSchools.useAiTries(actor.schoolId, tries, sampleAiTries))
    ? paid
    : fail('sample_ai_used_up');
}
