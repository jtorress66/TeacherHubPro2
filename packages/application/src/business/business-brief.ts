import {
  briefDay,
  briefIsDue,
  monthOf,
  ok,
  writingIsStale,
  type BusinessBrief,
  type Email,
  type LocalDate,
  type Result,
  type User,
} from '@thp/domain';
import type {
  AiCostMeter,
  BriefWriter,
  BusinessBriefRepository,
  BusinessMetrics,
  Mailer,
  MailTemplates,
  SeoReportRepository,
  UserDirectory,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import { budgetLeft, type BudgetDeps } from './budget.ts';
import { todaysSeo } from '../seo/seo.ts';
import type { UseCaseError } from '../errors.ts';

/** A brief costs about 2 cents; below this much left in the month, none is started. */
const minimumLeftMicros = 50_000;

export type DailyBriefRun = 'not_due' | 'done' | 'over_budget' | 'written' | 'failed';

/**
 * The worker's once-a-minute check: from 7:00 (Puerto Rico) it writes the day's brief once, or
 * one asked for earlier, records what the AI cost, and emails it to the owner's brief address
 * only (never to the other super admins, who read it on the page). A brief
 * that fails stays failed until someone asks again, so a broken AI never spends in a loop.
 */
export class RunDailyBrief {
  constructor(
    private readonly deps: BudgetDeps & {
      readonly briefs: BusinessBriefRepository;
      readonly businessMetrics: BusinessMetrics;
      readonly seoReports: SeoReportRepository;
      readonly briefWriter: BriefWriter;
      readonly meter: AiCostMeter;
      readonly userDirectory: Pick<UserDirectory, 'listByRole'>;
      readonly mailer: Mailer;
      readonly mailTemplates: MailTemplates;
      readonly appUrl: string;
      /** The one address the brief is emailed to (the owner's); null emails no one. */
      readonly briefTo: string | null;
    },
  ) {}

  async execute(): Promise<DailyBriefRun> {
    const { deps } = this;
    const now = deps.clock.now();
    const day = briefDay(now);
    const current = await deps.briefs.findByDay(day);
    const wanted =
      current === null
        ? briefIsDue(now)
        : current.status === 'requested' ||
          (current.status === 'writing' && writingIsStale(current.updatedAt, now));
    if (!wanted) return current === null ? 'not_due' : 'done';
    if ((await budgetLeft(deps)) < minimumLeftMicros) return 'over_budget';
    if (!(await deps.briefs.claim(day, now))) return 'done';

    const supers = await deps.userDirectory.listByRole('super_admin');
    const briefTo = deps.briefTo?.trim().toLowerCase() ?? '';
    // Written in the owner's language when the owner has an account here.
    const owner = supers.find((person) => person.email.toLowerCase() === briefTo);
    const language = owner?.language ?? supers[0]?.language ?? 'en';
    deps.meter.start();
    const [snapshot, seo] = await Promise.all([
      deps.businessMetrics.snapshot(now),
      todaysSeo(deps.seoReports, now),
    ]);
    const draft = await deps.briefWriter.write({ language, snapshot, seo });
    const costMicros = deps.meter.spentMicros();
    if (costMicros > 0) {
      await deps.aiSpend.record({ month: monthOf(now), feature: 'brief', costMicros, at: now });
    }
    const finished = deps.clock.now();
    if (!draft.ok) {
      await deps.briefs.fail(day, costMicros, finished);
      return 'failed';
    }
    await deps.briefs.finish(day, { ...draft.value, costMicros }, finished);
    if (briefTo !== '') {
      await deps.mailer.send({
        to: briefTo as Email,
        ...deps.mailTemplates.businessBrief({
          language,
          day,
          summary: draft.value.summary,
          actions: draft.value.actions,
          url: `${deps.appUrl}/${language}/app/super-admin/assistant`,
        }),
      });
    }
    return 'written';
  }
}

/** The "Write today's brief now" button: the worker writes it within a minute. */
export class RequestBusinessBrief {
  constructor(private readonly deps: BudgetDeps & { readonly briefs: BusinessBriefRepository }) {}

  async execute(input: {
    actor: User;
  }): Promise<Result<'requested' | 'exists' | 'over_budget', UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    if ((await budgetLeft(this.deps)) < minimumLeftMicros) return ok('over_budget');
    const now = this.deps.clock.now();
    return ok(await this.deps.briefs.request(briefDay(now), now));
  }
}

export interface BusinessAssistantPage {
  readonly today: LocalDate;
  /** Newest first, the last 14 days. */
  readonly briefs: readonly BusinessBrief[];
  readonly spentMicros: number;
  readonly capCents: number;
}

export class GetBusinessAssistant {
  constructor(private readonly deps: BudgetDeps & { readonly briefs: BusinessBriefRepository }) {}

  async execute(input: { actor: User }): Promise<Result<BusinessAssistantPage, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const now = this.deps.clock.now();
    const [briefs, spentMicros] = await Promise.all([
      this.deps.briefs.listRecent(14),
      this.deps.aiSpend.spentInMonth(monthOf(now)),
    ]);
    return ok({ today: briefDay(now), briefs, spentMicros, capCents: this.deps.capCents });
  }
}
