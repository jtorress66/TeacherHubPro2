import {
  canDraftOutreach,
  chatFacts,
  err,
  invalid,
  languages,
  maxShortTextLength,
  ok,
  outreachDraftingTimeoutMs,
  outreachEstimateMicros,
  outreachJobKind,
  type Job,
  type JobFailure,
  type Language,
  type Lead,
  type LeadId,
  type OutreachLetter,
  type Result,
  type User,
} from '@thp/domain';
import type {
  AiCostMeter,
  Clock,
  IdGenerator,
  JobQueue,
  LeadRepository,
  Mailer,
  MailTemplates,
  OutreachLetterRepository,
  OutreachWriter,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import { budgetLeft, recordSpend, type BudgetDeps } from '../business/budget.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';

// Sales follow-through: "Draft outreach letter" on a lead asks the worker for a letter from the
// founder; the founder edits and sends it (the lead becomes "contacted") or dismisses it.

const feature = 'marketing';
const maxLetterLength = 10_000;

const languageOf = (locale: string): Language =>
  (languages as readonly string[]).includes(locale) ? (locale as Language) : 'en';

/** "Draft outreach letter": queues the drafting, unless one is drafting or the budget is spent. */
export class RequestOutreachLetter {
  constructor(
    private readonly deps: BudgetDeps & {
      readonly leads: Pick<LeadRepository, 'findById'>;
      readonly outreachLetters: OutreachLetterRepository;
      readonly jobs: Pick<JobQueue, 'enqueue'>;
      readonly ids: IdGenerator;
    },
  ) {}

  async execute(input: {
    actor: User;
    leadId: LeadId;
  }): Promise<Result<'started' | 'running', UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const { deps } = this;
    const lead = await deps.leads.findById(input.leadId);
    if (lead === null || !canDraftOutreach(lead)) return fail('not_found');
    const now = deps.clock.now();
    const [latest] = await deps.outreachLetters.latestForLeads([lead.id]);
    const drafting =
      latest?.status === 'drafting' &&
      now.getTime() - latest.createdAt.getTime() < outreachDraftingTimeoutMs;
    if (drafting) return ok('running');
    if ((await budgetLeft(deps)) < outreachEstimateMicros) return fail('over_budget');
    const letter: OutreachLetter = {
      id: deps.ids.next(),
      leadId: lead.id,
      status: 'drafting',
      language: languageOf(lead.locale),
      subject: '',
      body: '',
      createdAt: now,
      closedAt: null,
    };
    await deps.outreachLetters.save(letter);
    await deps.jobs.enqueue({
      schoolId: input.actor.schoolId,
      ownerId: input.actor.id,
      kind: outreachJobKind,
      payload: { letterId: letter.id },
    });
    return ok('started');
  }
}

const letterIdOf = (payload: unknown): string | null => {
  const id = (payload as { letterId?: unknown } | null)?.letterId;
  return typeof id === 'string' && id !== '' ? id : null;
};

/** The worker side: drafts the letter; when the AI cannot, it stays for the founder to write. */
export class OutreachLetterHandler implements JobHandler {
  readonly kind = outreachJobKind;

  constructor(
    private readonly deps: BudgetDeps & {
      readonly leads: Pick<LeadRepository, 'findById'>;
      readonly outreachLetters: OutreachLetterRepository;
      readonly outreachWriter: OutreachWriter;
      readonly meter: AiCostMeter;
    },
  ) {}

  async handle(
    job: Job,
  ): Promise<Result<{ readonly status: OutreachLetter['status'] }, { readonly code: JobFailure }>> {
    const { deps } = this;
    const letterId = letterIdOf(job.payload);
    const letter = letterId === null ? null : await deps.outreachLetters.findById(letterId);
    const lead = letter === null ? null : await deps.leads.findById(letter.leadId);
    if (letter?.status !== 'drafting' || lead === null) return err({ code: 'failed' });
    deps.meter.start();
    try {
      const drafted = await deps.outreachWriter.draft({
        facts: chatFacts(),
        language: letter.language,
        firstName: lead.name.trim().split(/\s+/u)[0] ?? '',
        organization: lead.organization,
        role: lead.role,
        interest: lead.interest,
      });
      const done: OutreachLetter = drafted.ok
        ? { ...letter, status: 'drafted', ...drafted.value }
        : { ...letter, status: 'failed' };
      await deps.outreachLetters.save(done);
      return ok({ status: done.status });
    } finally {
      await recordSpend(deps, feature, deps.meter.spentMicros());
    }
  }
}

/** The newest letter of each lead on the Leads page; super admins only. */
export class ListLeadOutreach {
  constructor(private readonly deps: { readonly outreachLetters: OutreachLetterRepository }) {}

  async execute(input: {
    actor: User;
    leadIds: readonly LeadId[];
  }): Promise<Result<readonly OutreachLetter[], UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    return ok(await this.deps.outreachLetters.latestForLeads(input.leadIds));
  }
}

async function openLetter(
  letters: OutreachLetterRepository,
  actor: User,
  id: string,
): Promise<Result<OutreachLetter, UseCaseError>> {
  const allowed = requireSuperAdmin(actor);
  if (!allowed.ok) return allowed;
  const letter = await letters.findById(id);
  if (letter?.status !== 'drafted' && letter?.status !== 'failed') return fail('not_found');
  return ok(letter);
}

/** "Send": the letter as edited, signed by the founder; the lead becomes "contacted". */
export class SendOutreachLetter {
  constructor(
    private readonly deps: {
      readonly outreachLetters: OutreachLetterRepository;
      readonly leads: Pick<LeadRepository, 'findById' | 'save'>;
      readonly mailer: Mailer;
      readonly mailTemplates: Pick<MailTemplates, 'inboxReply'>;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    actor: User;
    letterId: string;
    language: Language;
    subject: string;
    body: string;
  }): Promise<Result<OutreachLetter, UseCaseError>> {
    const found = await openLetter(this.deps.outreachLetters, input.actor, input.letterId);
    if (!found.ok) return found;
    const subject = input.subject.trim();
    const body = input.body.trim();
    if (subject === '') return invalid('subject', 'required');
    if (subject.length > maxShortTextLength) return invalid('subject', 'too_long');
    if (body === '') return invalid('body', 'required');
    if (body.length > maxLetterLength) return invalid('body', 'too_long');
    const lead: Lead | null = await this.deps.leads.findById(found.value.leadId);
    if (lead === null) return fail('not_found');
    const language = languageOf(input.language);
    const content = this.deps.mailTemplates.inboxReply({ language, subject, body });
    const sent = await this.deps.mailer.send({ to: lead.email, ...content });
    if (!sent.ok) return fail('email_failed');
    const now = this.deps.clock.now();
    const letter: OutreachLetter = {
      ...found.value,
      status: 'sent',
      language,
      subject,
      body,
      closedAt: now,
    };
    await this.deps.outreachLetters.save(letter);
    if (lead.status === 'new') await this.deps.leads.save({ ...lead, status: 'contacted' });
    return ok(letter);
  }
}

/** "Dismiss": the letter goes away; the lead is not touched. */
export class DismissOutreachLetter {
  constructor(
    private readonly deps: {
      readonly outreachLetters: OutreachLetterRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    actor: User;
    letterId: string;
  }): Promise<Result<OutreachLetter, UseCaseError>> {
    const found = await openLetter(this.deps.outreachLetters, input.actor, input.letterId);
    if (!found.ok) return found;
    const letter: OutreachLetter = {
      ...found.value,
      status: 'dismissed',
      closedAt: this.deps.clock.now(),
    };
    await this.deps.outreachLetters.save(letter);
    return ok(letter);
  }
}
