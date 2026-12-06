import {
  defaultLanguage,
  followUpDue,
  followUpHasUnsubscribe,
  isLanguage,
  ok,
  planCatalog,
  trialDays,
  type Email,
  type FollowUpFacts,
  type Language,
  type Lead,
  type Result,
  type User,
} from '@thp/domain';
import type {
  Clock,
  EmailOptOuts,
  FollowUpLinks,
  FollowUpPrices,
  FollowUpLog,
  FollowUpSwitch,
  LeadRepository,
  Mailer,
  MailTemplates,
  RandomTokenGenerator,
  SubscriptionRepository,
  TokenHasher,
  UserRepository,
} from '@thp/ports';
import { findSchoolSubscription } from '../accounts/school-subscription.ts';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import { fail, type UseCaseError } from '../errors.ts';

const dayMs = 24 * 60 * 60 * 1000;
/** The last email goes out at most 14 days after a sign-up (7 days of trial, then up to 7). */
const lookBackMs = 15 * dayMs;

export interface SendFollowUpsDeps {
  readonly leads: LeadRepository;
  readonly followUps: FollowUpLog;
  readonly emailOptOuts: EmailOptOuts;
  readonly followUpSwitch: FollowUpSwitch;
  readonly users: UserRepository;
  readonly subscriptions: SubscriptionRepository;
  readonly mailer: Mailer;
  readonly mailTemplates: MailTemplates;
  readonly tokens: RandomTokenGenerator;
  readonly tokenHasher: TokenHasher;
  readonly clock: Clock;
  readonly appUrl: string;
}

const firstName = (name: string): string => name.trim().split(/\s+/u)[0] ?? name;

/** US dollars as written in an email: "$79", or "$9.99" when there are cents. */
const dollars = (cents: number): string =>
  `$${cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2)}`;

/** The plan catalog's prices, so an email never states a price the catalog does not have. */
const prices: FollowUpPrices = {
  monthly: dollars(planCatalog.individual_monthly.priceCents),
  yearly: dollars(planCatalog.individual_yearly.priceCents),
  school: dollars(planCatalog.school.priceCents),
  schoolMinimum: planCatalog.school.minimumSeats,
  district: dollars(planCatalog.district.priceCents),
  districtMinimum: planCatalog.district.minimumSeats,
};

/**
 * Sends each recent lead the automatic email due now (thank-you, follow-up, welcome, trial
 * check-in, after the trial), in their language, while the super admin's switch is on. Safe to run
 * as often as wanted: each email is recorded once sent, and one the mailer refused is tried again
 * next time. Returns how many were sent.
 */
export class SendFollowUps {
  constructor(private readonly deps: SendFollowUpsDeps) {}

  async execute(): Promise<number> {
    const { deps } = this;
    if (!(await deps.followUpSwitch.isOn())) return 0;
    const now = deps.clock.now();
    const leads = await deps.leads.listReceivedSince(new Date(now.getTime() - lookBackMs));
    let sent = 0;
    for (const lead of leads) {
      if (await this.sendDue(lead, now)) sent += 1;
    }
    return sent;
  }

  private async sendDue(lead: Lead, now: Date): Promise<boolean> {
    const { deps } = this;
    const facts: FollowUpFacts = {
      lead,
      account: await this.accountOf(lead.email),
      sent: await deps.followUps.sentFor(lead.id),
      optedOut: await deps.emailOptOuts.has(lead.email),
      now,
    };
    const kind = followUpDue(facts);
    if (kind === null) return false;
    const language: Language = isLanguage(lead.locale) ? lead.locale : defaultLanguage;
    const token = followUpHasUnsubscribe(kind) ? deps.tokens.generate() : null;
    const mail = await deps.mailer.send({
      to: lead.email,
      ...deps.mailTemplates.followUp({
        kind,
        language,
        firstName: firstName(lead.name),
        trialDays,
        links: this.links(language),
        prices,
        unsubscribeUrl:
          token === null
            ? null
            : `${deps.appUrl}/${language}/unsubscribe?token=${encodeURIComponent(token)}`,
      }),
    });
    if (!mail.ok) return false;
    await deps.followUps.record({
      leadId: lead.id,
      kind,
      sentAt: now,
      unsubscribeTokenHash: token === null ? null : await deps.tokenHasher.hash(token),
    });
    return true;
  }

  /** The trial of the account this address made, if it made one. */
  private async accountOf(email: Email): Promise<FollowUpFacts['account']> {
    const user = await this.deps.users.findByEmail(email);
    if (user === null) return null;
    const subscription = await findSchoolSubscription(this.deps.subscriptions, user.schoolId);
    if (subscription?.ownerId !== user.id) return null;
    return { status: subscription.status, trialEndsAt: subscription.trialEndsAt };
  }

  private links(language: Language): FollowUpLinks {
    const page = (path: string) => `${this.deps.appUrl}/${language}${path}`;
    return {
      demo: page('/demo'),
      freeTools: page('/free-tools'),
      pricing: page('/pricing'),
      signup: page('/signup'),
      help: page('/help'),
      billing: page('/app/billing'),
      login: page('/login'),
      resources: page('/resources'),
      privacy: page('/privacy'),
    };
  }
}

/** The unsubscribe link in a check-in email: that address gets no more check-ins. */
export class UnsubscribeFromFollowUps {
  constructor(
    private readonly deps: {
      readonly followUps: FollowUpLog;
      readonly emailOptOuts: EmailOptOuts;
      readonly tokenHasher: TokenHasher;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: { token: string }): Promise<Result<true, UseCaseError>> {
    const email = await this.deps.followUps.emailForUnsubscribe(
      await this.deps.tokenHasher.hash(input.token),
    );
    if (email === null) return fail('not_found');
    await this.deps.emailOptOuts.add(email, this.deps.clock.now());
    return ok(true);
  }
}

/** Whether the automatic emails go out; super admins only. */
export class GetFollowUpSwitch {
  constructor(private readonly deps: { readonly followUpSwitch: FollowUpSwitch }) {}

  async execute(input: { actor: User }): Promise<Result<boolean, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    return ok(await this.deps.followUpSwitch.isOn());
  }
}

/** Turns the automatic emails on or off; super admins only. */
export class SetFollowUpSwitch {
  constructor(private readonly deps: { readonly followUpSwitch: FollowUpSwitch }) {}

  async execute(input: { actor: User; on: boolean }): Promise<Result<boolean, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    await this.deps.followUpSwitch.set(input.on);
    return ok(input.on);
  }
}
