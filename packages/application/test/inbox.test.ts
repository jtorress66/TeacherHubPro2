import { describe, expect, it } from 'vitest';
import {
  err,
  inboxJobKind,
  monthOf,
  type InboxMessage,
  type Job,
  type JobId,
  type User,
} from '@thp/domain';
import type { AiCostMeter } from '@thp/ports';
import {
  anInboxMessage,
  aReceivedMail,
  aUser,
  FakeInboundMailVerifier,
  FakeInboxReplyWriter,
  FakeMailer,
  FakeReceivedMailReader,
  InMemoryAiSpendLedger,
  InMemoryInboxRepository,
} from '@thp/testing';
import {
  AcceptInboundEmail,
  CaptureLead,
  DismissInboxMessage,
  InboxEmailHandler,
  ListInbox,
  SendInboxReply,
} from '../src/index.ts';
import { makeWorld, signedUp } from './world.ts';

const owner = aUser({
  id: 'owner' as User['id'],
  role: 'super_admin',
  email: 'jtorres@x.test',
});
const teacher = aUser({ role: 'teacher' });
const forbidden = { ok: false, error: { code: 'forbidden' } };

class Meter implements AiCostMeter {
  total = 0;
  start() {
    this.total = 0;
  }
  spentMicros() {
    return this.total;
  }
}

const setup = (
  mails: ConstructorParameters<typeof FakeReceivedMailReader>[0] = {},
  options: { capCents?: number; writer?: FakeInboxReplyWriter } = {},
) => {
  const world = makeWorld();
  const meter = new Meter();
  const writer = options.writer ?? new FakeInboxReplyWriter();
  const deps = {
    ...world,
    inbox: new InMemoryInboxRepository(),
    reader: new FakeReceivedMailReader(mails),
    inboxWriter: {
      draft: (request: Parameters<FakeInboxReplyWriter['draft']>[0]) => {
        meter.total += 8_000;
        return writer.draft(request);
      },
    },
    aiSpend: new InMemoryAiSpendLedger(),
    capCents: options.capCents ?? 1000,
    meter,
    verifier: new FakeInboundMailVerifier(),
    userDirectory: { listByRole: () => Promise.resolve([owner]) },
  };
  return { world, deps, writer };
};

const job = (emailId: unknown): Job => ({
  id: 'job-1' as JobId,
  schoolId: owner.schoolId,
  ownerId: owner.id,
  kind: inboxJobKind,
  payload: { emailId },
  status: 'running',
  result: null,
  error: null,
  attempts: 1,
  createdAt: new Date(),
  startedAt: new Date(),
  finishedAt: null,
  progress: null,
});

const contactLead = (world: ReturnType<typeof makeWorld>, email: string, name = 'Ana Ruiz') =>
  new CaptureLead({ ...world, leadsNotifyEmail: null }).execute({
    name,
    email,
    organization: null,
    role: 'teacher',
    phone: null,
    interest: 'pricing',
    source: 'contact',
    message: null,
    locale: 'es',
    page: null,
  });

describe('AcceptInboundEmail', () => {
  it('queues a job to read a new email, owned by a super admin', async () => {
    const { deps } = setup();
    const accepted = await new AcceptInboundEmail(deps).execute({
      payload: 'email-1',
      signature: { id: 'msg', timestamp: '1', signature: 'valid' },
    });
    expect(accepted).toEqual({ ok: true, value: 'queued' });
    expect(await deps.jobs.countUnfinished(inboxJobKind)).toBe(1);
  });

  it('refuses a notice with a bad signature and ignores other kinds of notice', async () => {
    const { deps } = setup();
    const accept = new AcceptInboundEmail(deps);
    expect(
      await accept.execute({
        payload: 'email-1',
        signature: { id: 'msg', timestamp: '1', signature: 'forged' },
      }),
    ).toEqual({ ok: false, error: { code: 'invalid_signature' } });
    expect(
      await accept.execute({
        payload: '',
        signature: { id: 'm', timestamp: '1', signature: 'valid' },
      }),
    ).toEqual({ ok: true, value: 'ignored' });
    expect(await deps.jobs.countUnfinished(inboxJobKind)).toBe(0);
  });
});

describe('InboxEmailHandler', () => {
  it('keeps an email from a lead, without the quoted part, with an AI draft', async () => {
    const { world, deps, writer } = setup({ 'email-1': aReceivedMail() });
    await contactLead(world, 'ana@school.edu');

    const handled = await new InboxEmailHandler(deps).handle(job('email-1'));

    expect(handled).toEqual({ ok: true, value: { stored: 'drafted' } });
    const [kept] = await deps.inbox.listOpen();
    expect(kept).toMatchObject({
      providerId: 'email-1',
      fromEmail: 'ana@school.edu',
      fromName: 'Ana Ruiz',
      sender: 'lead',
      subject: 'Pricing for our school',
      body: 'How much is the school plan for 12 teachers?',
      messageId: '<abc@mail.school.edu>',
      status: 'drafted',
      draft: { language: 'en', subject: 'Re: Pricing for our school' },
    });
    // The AI is told the first name and the new text only; never the address.
    expect(writer.requests).toHaveLength(1);
    expect(writer.requests[0]).toMatchObject({
      sender: 'lead',
      firstName: 'Ana',
      body: 'How much is the school plan for 12 teachers?',
    });
    expect(JSON.stringify(writer.requests[0])).not.toContain('@');
    expect(await deps.aiSpend.spentInMonth(monthOf(deps.clock.now()))).toBeGreaterThan(0);
  });

  it('knows a customer by their account and stores each email once', async () => {
    const { world, deps } = setup({
      'email-2': aReceivedMail({ from: 'Teacher <teacher@school.edu>' }),
    });
    await signedUp(world, 'teacher@school.edu');
    const handler = new InboxEmailHandler(deps);

    await handler.handle(job('email-2'));
    expect(await handler.handle(job('email-2'))).toEqual({ ok: true, value: { stored: null } });

    const open = await deps.inbox.listOpen();
    expect(open.map((m) => [m.sender, m.fromEmail])).toEqual([['customer', 'teacher@school.edu']]);
  });

  it('leaves out email from anyone who is not a lead or a customer, unread by the AI', async () => {
    const { deps, writer } = setup({ 'email-3': aReceivedMail({ from: 'spam@spam.test' }) });

    expect(await new InboxEmailHandler(deps).handle(job('email-3'))).toEqual({
      ok: true,
      value: { stored: null },
    });
    expect(await deps.inbox.listOpen()).toEqual([]);
    expect(writer.requests).toEqual([]);
  });

  it('flags an email that may be about a student and never sends it to the AI', async () => {
    const { world, deps, writer } = setup({
      'email-4': aReceivedMail({ text: 'Mi hija Sofía no puede entrar a su tarea.' }),
    });
    await contactLead(world, 'ana@school.edu');

    expect(await new InboxEmailHandler(deps).handle(job('email-4'))).toEqual({
      ok: true,
      value: { stored: 'flagged' },
    });
    expect(writer.requests).toEqual([]);
    const [kept] = await deps.inbox.listOpen();
    expect(kept).toMatchObject({ status: 'flagged', draft: null });
  });

  it('flags a privacy or refund question for the founder himself, unread by the AI', async () => {
    const { world, deps, writer } = setup({
      'email-8': aReceivedMail({
        subject: 'Refund',
        text: 'I was charged twice, I want a refund.',
      }),
      'email-9': aReceivedMail({ subject: 'Data', text: 'Please delete my data.' }),
    });
    await contactLead(world, 'ana@school.edu');
    const handler = new InboxEmailHandler(deps);

    expect(await handler.handle(job('email-8'))).toEqual({
      ok: true,
      value: { stored: 'flagged' },
    });
    expect(await handler.handle(job('email-9'))).toEqual({
      ok: true,
      value: { stored: 'flagged' },
    });
    expect(writer.requests).toEqual([]);
  });

  it('keeps the email without a draft when the AI is down or the budget is spent', async () => {
    const down = setup(
      { 'email-5': aReceivedMail() },
      { writer: new FakeInboxReplyWriter(err({ code: 'ai_unavailable' })) },
    );
    await contactLead(down.world, 'ana@school.edu');
    expect(await new InboxEmailHandler(down.deps).handle(job('email-5'))).toEqual({
      ok: true,
      value: { stored: 'waiting' },
    });

    const broke = setup({ 'email-6': aReceivedMail() }, { capCents: 0 });
    await contactLead(broke.world, 'ana@school.edu');
    expect(await new InboxEmailHandler(broke.deps).handle(job('email-6'))).toEqual({
      ok: true,
      value: { stored: 'waiting' },
    });
    expect(broke.writer.requests).toEqual([]);
  });

  it('fails the job when the email cannot be read now, and skips one that is gone', async () => {
    const { deps } = setup({ 'email-7': aReceivedMail() });
    deps.reader.down = true;
    expect(await new InboxEmailHandler(deps).handle(job('email-7'))).toEqual({
      ok: false,
      error: { code: 'failed' },
    });
    deps.reader.down = false;
    expect(await new InboxEmailHandler(deps).handle(job('gone'))).toEqual({
      ok: true,
      value: { stored: null },
    });
    expect(await new InboxEmailHandler(deps).handle(job(42))).toEqual({
      ok: false,
      error: { code: 'failed' },
    });
  });
});

describe('ListInbox', () => {
  it('shows super admins the open emails and the recently closed ones', async () => {
    const { deps } = setup();
    await deps.inbox.save(anInboxMessage());
    await deps.inbox.save(
      anInboxMessage({
        id: 'done' as InboxMessage['id'],
        providerId: 'p2',
        status: 'dismissed',
        closedAt: new Date('2026-12-06T13:00:00Z'),
      }),
    );
    const listed = await new ListInbox(deps).execute({ actor: owner });
    expect(listed.ok && listed.value.open.map((m) => m.id)).toEqual(['inbox-1']);
    expect(listed.ok && listed.value.closed.map((m) => m.id)).toEqual(['done']);
    expect(await new ListInbox(deps).execute({ actor: teacher })).toEqual(forbidden);
  });
});

describe('SendInboxReply', () => {
  const input = {
    actor: owner,
    messageId: 'inbox-1' as InboxMessage['id'],
    language: 'es' as const,
    subject: 'Re: Precios',
    body: 'Hola, Ana:\n\nEl plan School cuesta $6 por maestro.',
  };

  it('sends the edited reply in the same conversation, signed in its language', async () => {
    const { deps } = setup();
    const mailer = new FakeMailer();
    await deps.inbox.save(anInboxMessage());

    const sent = await new SendInboxReply({ ...deps, mailer }).execute(input);

    expect(sent.ok).toBe(true);
    expect(mailer.outbox).toEqual([
      {
        to: 'ana@school.edu',
        subject: 'Re: Precios',
        html: '<p>[es] Hola, Ana:\n\nEl plan School cuesta $6 por maestro.</p>',
        text: '[es] Hola, Ana:\n\nEl plan School cuesta $6 por maestro.',
        inReplyTo: '<abc@mail.school.edu>',
      },
    ]);
    const saved = await deps.inbox.findById(input.messageId);
    expect(saved).toMatchObject({
      status: 'replied',
      reply: { language: 'es', subject: 'Re: Precios', body: input.body },
    });
    expect(saved?.closedAt).not.toBeNull();
    // Once only.
    expect(await new SendInboxReply({ ...deps, mailer }).execute(input)).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
  });

  it('refuses an empty reply, a failed send, and anyone but a super admin', async () => {
    const { deps } = setup();
    await deps.inbox.save(anInboxMessage());
    const send = (mailer: FakeMailer, overrides = {}) =>
      new SendInboxReply({ ...deps, mailer }).execute({ ...input, ...overrides });

    expect(await send(new FakeMailer(), { body: '  ' })).toEqual({
      ok: false,
      error: { field: 'body', code: 'required' },
    });
    expect(await send(new FakeMailer({ reject: true }))).toEqual({
      ok: false,
      error: { code: 'email_failed' },
    });
    expect(await send(new FakeMailer(), { actor: teacher })).toEqual(forbidden);
    expect((await deps.inbox.findById(input.messageId))?.status).toBe('drafted');
  });

  it('uses Re: and the email’s subject when the subject is left blank', async () => {
    const { deps } = setup();
    const mailer = new FakeMailer();
    await deps.inbox.save(anInboxMessage());
    await new SendInboxReply({ ...deps, mailer }).execute({ ...input, subject: ' ' });
    expect(mailer.outbox[0]?.subject).toBe('Re: Pricing for our school');
  });
});

describe('DismissInboxMessage', () => {
  it('closes an email without replying; super admins only', async () => {
    const { deps } = setup();
    await deps.inbox.save(anInboxMessage());
    const id = 'inbox-1' as InboxMessage['id'];
    expect(await new DismissInboxMessage(deps).execute({ actor: teacher, messageId: id })).toEqual(
      forbidden,
    );
    const dismissed = await new DismissInboxMessage(deps).execute({ actor: owner, messageId: id });
    expect(dismissed.ok && dismissed.value.status).toBe('dismissed');
    expect(await deps.inbox.listOpen()).toEqual([]);
  });
});
