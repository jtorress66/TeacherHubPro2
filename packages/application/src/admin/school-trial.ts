import {
  endTrialNow,
  err,
  grantTrialDays,
  ok,
  type AuditEventId,
  type Result,
  type SchoolId,
  type Subscription,
  type User,
} from '@thp/domain';
import type { AuditLog, Clock, IdGenerator, SubscriptionRepository } from '@thp/ports';
import { findSchoolSubscription } from '../accounts/school-subscription.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { requireOwner, requireSuperAdmin } from './admin-access.ts';

export type SchoolTrial = Pick<Subscription, 'status' | 'trialEndsAt'>;

const trialOf = (subscription: Subscription): SchoolTrial => ({
  status: subscription.status,
  trialEndsAt: subscription.trialEndsAt,
});

/** A school's subscription status and trial end, for a super admin; null when it has none. */
export class GetSchoolTrial {
  constructor(private readonly deps: { readonly subscriptions: SubscriptionRepository }) {}

  async execute(input: {
    readonly actor: User;
    readonly schoolId: SchoolId;
  }): Promise<Result<SchoolTrial | null, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const subscription = await findSchoolSubscription(this.deps.subscriptions, input.schoolId);
    return ok(subscription === null ? null : trialOf(subscription));
  }
}

interface OwnerTrialDeps {
  readonly subscriptions: SubscriptionRepository;
  readonly auditLog: AuditLog;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  /** The platform owner's address (OWNER_EMAIL): only the owner changes a school's trial. */
  readonly ownerEmail: string | null;
}

async function recordTrialChange(
  deps: OwnerTrialDeps,
  event: {
    actor: User;
    schoolId: SchoolId;
    action: 'school_trial_extended' | 'school_trial_ended';
  },
  count: number | null,
): Promise<void> {
  await deps.auditLog.record({
    id: deps.ids.next() as AuditEventId,
    schoolId: event.schoolId,
    actorId: event.actor.id,
    action: event.action,
    targetId: null,
    at: deps.clock.now(),
    review: null,
    count,
    classId: null,
  });
}

/**
 * The owner gives a school more trial days, for example an app reviewer or a pilot school.
 * It is written in the school's activity log; a paying school is left alone.
 */
export class ExtendSchoolTrial {
  constructor(private readonly deps: OwnerTrialDeps) {}

  /** Whether the person may change schools' trials: the owner only. */
  isOpenTo(actor: User): boolean {
    return requireOwner(actor, this.deps.ownerEmail).ok;
  }

  async execute(input: {
    readonly actor: User;
    readonly schoolId: SchoolId;
    readonly days: number;
  }): Promise<Result<SchoolTrial, UseCaseError>> {
    const { actor, schoolId, days } = input;
    const allowed = requireOwner(actor, this.deps.ownerEmail);
    if (!allowed.ok) return allowed;
    const subscription = await findSchoolSubscription(this.deps.subscriptions, schoolId);
    if (subscription === null) return fail('not_found');
    const now = this.deps.clock.now();
    const extended = grantTrialDays(subscription, days, now);
    if (!extended.ok) {
      const { error } = extended;
      return 'field' in error ? err(error) : fail('school_is_paying');
    }
    await this.deps.subscriptions.save(extended.value);
    await recordTrialChange(this.deps, { actor, schoolId, action: 'school_trial_extended' }, days);
    return ok(trialOf(extended.value));
  }
}

/**
 * The owner ends a school's running trial at once, for example to see what a school sees after
 * it. Everything closes for its teachers, students and families; more trial days undo it.
 */
export class EndSchoolTrial {
  constructor(private readonly deps: OwnerTrialDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly schoolId: SchoolId;
  }): Promise<Result<SchoolTrial, UseCaseError>> {
    const { actor, schoolId } = input;
    const allowed = requireOwner(actor, this.deps.ownerEmail);
    if (!allowed.ok) return allowed;
    const subscription = await findSchoolSubscription(this.deps.subscriptions, schoolId);
    if (subscription === null) return fail('not_found');
    const ended = endTrialNow(subscription, this.deps.clock.now());
    if (!ended.ok) {
      return fail(
        ended.error.code === 'trial_already_over' ? 'trial_already_over' : 'school_is_paying',
      );
    }
    await this.deps.subscriptions.save(ended.value);
    await recordTrialChange(this.deps, { actor, schoolId, action: 'school_trial_ended' }, null);
    return ok(trialOf(ended.value));
  }
}
