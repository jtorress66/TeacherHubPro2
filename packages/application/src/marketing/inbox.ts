import {
  chatFacts,
  inboxDraftEstimateMicros,
  inboxJobKind,
  invalid,
  isOpenInboxMessage,
  languages,
  maxInboxBodyLength,
  maxInboxReplyLength,
  personalReplyReason,
  ok,
  err,
  parseMailbox,
  replySubject,
  withoutQuotedReply,
  type Email,
  type InboxDraft,
  type InboxMessage,
  type InboxMessageId,
  type InboxSender,
  type InboxStatus,
  type Job,
  type JobFailure,
  type Language,
  type Result,
  type User,
} from '@thp/domain';
import type {
  AiCostMeter,
  Clock,
  IdGenerator,
  InboundMailVerifier,
  InboundSignature,
  InboxReplyWriter,
  InboxRepository,
  JobQueue,
  LeadRepository,
  Mailer,
  MailTemplates,
  ReceivedMailReader,
  UserDirectory,
  UserRepository,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import { budgetLeft, recordSpend, type BudgetDeps } from '../business/budget.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';

// The founder's inbox: the team's mailbox forwards a copy of each email to the mail provider,
// which tells the app. Only email from leads and customers is kept; the assistant drafts a reply
// to each, unless it may be about a student. The founder edits and sends, or dismisses.

const feature = 'inbox';
const closedShown = 20;

/** The webhook: checks the notice is real and queues the reading for the worker. */
export class AcceptInboundEmail {
  constructor(
    private readonly deps: {
      readonly verifier: InboundMailVerifier;
      readonly jobs: Pick<JobQueue, 'enqueue'>;
      readonly userDirectory: Pick<UserDirectory, 'listByRole'>;
    },
  ) {}

  async execute(input: {
    readonly payload: string;
    readonly signature: InboundSignature;
  }): Promise<Result<'queued' | 'ignored', UseCaseError>> {
    const notice = this.deps.verifier.verify(input.payload, input.signature);
    if (!notice.ok) return fail('invalid_signature');
    if (notice.value === null) return ok('ignored');
    const [owner] = await this.deps.userDirectory.listByRole('super_admin');
    if (owner === undefined) return ok('ignored');
    await this.deps.jobs.enqueue({
      schoolId: owner.schoolId,
      ownerId: owner.id,
      kind: inboxJobKind,
      payload: { emailId: notice.value.emailId },
    });
    return ok('queued');
  }
}

interface HandlerDeps extends BudgetDeps {
  readonly reader: ReceivedMailReader;
  readonly inbox: InboxRepository;
  readonly users: Pick<UserRepository, 'findByEmail'>;
  readonly leads: Pick<LeadRepository, 'search'>;
  readonly inboxWriter: InboxReplyWriter;
  readonly ids: IdGenerator;
  readonly meter: AiCostMeter;
}

/** Who wrote, when they are a customer (an account) or a lead; null for anyone else. */
async function senderOf(
  deps: HandlerDeps,
  email: Email,
): Promise<{ readonly sender: InboxSender; readonly name: string } | null> {
  const user = await deps.users.findByEmail(email);
  if (user !== null) return { sender: 'customer', name: user.name };
  const leads = await deps.leads.search({ text: email, limit: 20 });
  const lead = leads.find((l) => l.email === email);
  return lead === undefined ? null : { sender: 'lead', name: lead.name };
}

const emailIdOf = (payload: unknown): string | null => {
  const id = (payload as { emailId?: unknown } | null)?.emailId;
  return typeof id === 'string' && id !== '' ? id : null;
};

/** The worker side: reads one received email, keeps it when it matters and drafts a reply. */
export class InboxEmailHandler implements JobHandler {
  readonly kind = inboxJobKind;

  constructor(private readonly deps: HandlerDeps) {}

  async handle(
    job: Job,
  ): Promise<Result<{ readonly stored: InboxStatus | null }, { readonly code: JobFailure }>> {
    const { deps } = this;
    const emailId = emailIdOf(job.payload);
    if (emailId === null) return err({ code: 'failed' });
    if ((await deps.inbox.findByProviderId(emailId)) !== null) return ok({ stored: null });
    const mail = await deps.reader.read(emailId);
    if (!mail.ok)
      return mail.error === 'not_found' ? ok({ stored: null }) : err({ code: 'failed' });
    const from = parseMailbox(mail.value.from);
    const known = from === null ? null : await senderOf(deps, from.email);
    if (from === null || known === null) return ok({ stored: null });
    const subject = mail.value.subject.trim().slice(0, 300);
    const body = withoutQuotedReply(mail.value.text).slice(0, maxInboxBodyLength);
    const name = known.name.trim() === '' ? from.name : known.name.trim();
    const draft =
      personalReplyReason(`${subject}\n${body}`) !== null
        ? 'flagged'
        : await this.draft({ sender: known.sender, name, subject, body });
    const message: InboxMessage = {
      id: deps.ids.next() as InboxMessageId,
      providerId: emailId,
      fromEmail: from.email,
      fromName: name,
      sender: known.sender,
      subject,
      body,
      messageId: mail.value.messageId,
      receivedAt: mail.value.receivedAt,
      status: draft === 'flagged' ? 'flagged' : draft === null ? 'waiting' : 'drafted',
      draft: draft === 'flagged' ? null : draft,
      reply: null,
      closedAt: null,
    };
    await deps.inbox.save(message);
    return ok({ stored: message.status });
  }

  /** The AI's draft, or null when it is unavailable or the month's budget is spent. */
  private async draft(email: {
    readonly sender: InboxSender;
    readonly name: string;
    readonly subject: string;
    readonly body: string;
  }): Promise<InboxDraft | null> {
    const { deps } = this;
    if ((await budgetLeft(deps)) < inboxDraftEstimateMicros) return null;
    deps.meter.start();
    try {
      const drafted = await deps.inboxWriter.draft({
        facts: chatFacts(),
        sender: email.sender,
        firstName: email.name.split(/\s+/u)[0] ?? '',
        subject: email.subject,
        body: email.body,
      });
      return drafted.ok ? drafted.value : null;
    } finally {
      await recordSpend(deps, feature, deps.meter.spentMicros());
    }
  }
}

export interface InboxList {
  /** Waiting for a reply, oldest first. */
  readonly open: readonly InboxMessage[];
  /** Replied to or dismissed lately, most recent first. */
  readonly closed: readonly InboxMessage[];
}

/** The inbox, for super admins. */
export class ListInbox {
  constructor(private readonly deps: { readonly inbox: InboxRepository }) {}

  async execute(input: { actor: User }): Promise<Result<InboxList, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const [open, closed] = await Promise.all([
      this.deps.inbox.listOpen(),
      this.deps.inbox.listClosed(closedShown),
    ]);
    return ok({ open, closed });
  }
}

async function openMessage(
  inbox: InboxRepository,
  actor: User,
  id: InboxMessageId,
): Promise<Result<InboxMessage, UseCaseError>> {
  const allowed = requireSuperAdmin(actor);
  if (!allowed.ok) return allowed;
  const message = await inbox.findById(id);
  if (message === null || !isOpenInboxMessage(message)) return fail('not_found');
  return ok(message);
}

/** "Send": the reply as edited, from the team's address, in the same conversation, signed. */
export class SendInboxReply {
  constructor(
    private readonly deps: {
      readonly inbox: InboxRepository;
      readonly mailer: Mailer;
      readonly mailTemplates: Pick<MailTemplates, 'inboxReply'>;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    actor: User;
    messageId: InboxMessageId;
    language: Language;
    subject: string;
    body: string;
  }): Promise<Result<InboxMessage, UseCaseError>> {
    const found = await openMessage(this.deps.inbox, input.actor, input.messageId);
    if (!found.ok) return found;
    const message = found.value;
    const body = input.body.trim();
    if (body === '') return invalid('body', 'required');
    if (body.length > maxInboxReplyLength) return invalid('body', 'too_long');
    const language = languages.includes(input.language) ? input.language : 'en';
    const subject =
      input.subject.trim() === '' ? replySubject(message.subject) : input.subject.trim();
    const content = this.deps.mailTemplates.inboxReply({ language, subject, body });
    const sent = await this.deps.mailer.send({
      to: message.fromEmail,
      subject: content.subject,
      html: content.html,
      text: content.text,
      ...(message.messageId === null ? {} : { inReplyTo: message.messageId }),
    });
    if (!sent.ok) return fail('email_failed');
    const now = this.deps.clock.now();
    const replied: InboxMessage = {
      ...message,
      status: 'replied',
      reply: { language, subject, body, sentAt: now },
      closedAt: now,
    };
    await this.deps.inbox.save(replied);
    return ok(replied);
  }
}

/** "Dismiss": closes the email without a reply (answered elsewhere, or nothing to answer). */
export class DismissInboxMessage {
  constructor(private readonly deps: { readonly inbox: InboxRepository; readonly clock: Clock }) {}

  async execute(input: {
    actor: User;
    messageId: InboxMessageId;
  }): Promise<Result<InboxMessage, UseCaseError>> {
    const found = await openMessage(this.deps.inbox, input.actor, input.messageId);
    if (!found.ok) return found;
    const dismissed: InboxMessage = {
      ...found.value,
      status: 'dismissed',
      closedAt: this.deps.clock.now(),
    };
    await this.deps.inbox.save(dismissed);
    return ok(dismissed);
  }
}
