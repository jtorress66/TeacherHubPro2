import { describe, expect, it } from 'vitest';
import {
  err,
  monthOf,
  outreachJobKind,
  type Job,
  type JobId,
  type LeadId,
  type User,
} from '@thp/domain';
import type { AiCostMeter } from '@thp/ports';
import {
  aUser,
  anOutreachLetter,
  FakeMailer,
  FakeOutreachWriter,
  InMemoryAiSpendLedger,
  InMemoryOutreachLetterRepository,
} from '@thp/testing';
import {
  CaptureLead,
  DismissOutreachLetter,
  ListLeadOutreach,
  OutreachLetterHandler,
  RequestOutreachLetter,
  SendOutreachLetter,
} from '../src/index.ts';
import { makeWorld } from './world.ts';

const owner = aUser({ id: 'owner' as User['id'], role: 'super_admin' });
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

const setup = async (options: { capCents?: number; writer?: FakeOutreachWriter } = {}) => {
  const world = makeWorld();
  const meter = new Meter();
  const writer = options.writer ?? new FakeOutreachWriter();
  const deps = {
    ...world,
    outreachLetters: new InMemoryOutreachLetterRepository(),
    aiSpend: new InMemoryAiSpendLedger(),
    capCents: options.capCents ?? 1000,
    meter,
    outreachWriter: {
      draft: (request: Parameters<FakeOutreachWriter['draft']>[0]) => {
        meter.total += 9_000;
        return writer.draft(request);
      },
    },
  };
  const captured = await new CaptureLead({ ...world, leadsNotifyEmail: null }).execute({
    name: 'Ana Ruiz',
    email: 'ana@school.edu',
    organization: 'Colegio San José',
    role: 'principal',
    phone: '787-555-0100',
    interest: 'school',
    source: 'contact',
    message: 'Mi hija está en tercer grado.',
    locale: 'es',
    page: null,
  });
  if (!captured.ok) throw new Error('lead not captured');
  return { deps, writer, leadId: captured.value.id };
};

const job = (letterId: unknown): Job => ({
  id: 'job-1' as JobId,
  schoolId: owner.schoolId,
  ownerId: owner.id,
  kind: outreachJobKind,
  payload: { letterId },
  status: 'running',
  result: null,
  error: null,
  attempts: 1,
  createdAt: new Date(),
  startedAt: new Date(),
  finishedAt: null,
  progress: null,
});

describe('RequestOutreachLetter and OutreachLetterHandler', () => {
  it('drafts a letter in the lead’s language, told only first name, school, role and interest', async () => {
    const { deps, writer, leadId } = await setup();

    const asked = await new RequestOutreachLetter(deps).execute({ actor: owner, leadId });
    expect(asked).toEqual({ ok: true, value: 'started' });
    expect(await deps.jobs.countUnfinished(outreachJobKind)).toBe(1);
    const [waiting] = await deps.outreachLetters.latestForLeads([leadId]);
    expect(waiting).toMatchObject({ status: 'drafting', language: 'es' });

    expect(await new OutreachLetterHandler(deps).handle(job(waiting?.id))).toEqual({
      ok: true,
      value: { status: 'drafted' },
    });
    expect(await deps.outreachLetters.findById(waiting?.id ?? '')).toMatchObject({
      status: 'drafted',
      subject: 'TeacherHubPro para su escuela',
    });
    expect(writer.requests).toEqual([
      expect.objectContaining({
        language: 'es',
        firstName: 'Ana',
        organization: 'Colegio San José',
        role: 'principal',
        interest: 'school',
      }),
    ]);
    // Never the address, phone or their message (which may be about a child).
    const told = JSON.stringify(writer.requests[0]);
    expect(told).not.toContain('@');
    expect(told).not.toContain('555');
    expect(told).not.toContain('hija');
    expect(await deps.aiSpend.spentInMonth(monthOf(deps.clock.now()))).toBe(9_000);
  });

  it('says "running" while a letter is drafting, and refuses over budget or for anyone else', async () => {
    const { deps, leadId } = await setup();
    const request = new RequestOutreachLetter(deps);
    await request.execute({ actor: owner, leadId });
    expect(await request.execute({ actor: owner, leadId })).toEqual({ ok: true, value: 'running' });
    expect(await request.execute({ actor: teacher, leadId })).toEqual(forbidden);
    expect(await request.execute({ actor: owner, leadId: 'nope' as LeadId })).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
    const broke = await setup({ capCents: 0 });
    expect(
      await new RequestOutreachLetter(broke.deps).execute({ actor: owner, leadId: broke.leadId }),
    ).toEqual({ ok: false, error: { code: 'over_budget' } });
  });

  it('keeps the letter as failed when the AI cannot draft it, so it can be written by hand', async () => {
    const { deps, leadId } = await setup({
      writer: new FakeOutreachWriter(err({ code: 'ai_unavailable' })),
    });
    await new RequestOutreachLetter(deps).execute({ actor: owner, leadId });
    const [letter] = await deps.outreachLetters.latestForLeads([leadId]);
    expect(await new OutreachLetterHandler(deps).handle(job(letter?.id))).toEqual({
      ok: true,
      value: { status: 'failed' },
    });
    expect(await new OutreachLetterHandler(deps).handle(job(42))).toEqual({
      ok: false,
      error: { code: 'failed' },
    });
  });
});

describe('SendOutreachLetter and DismissOutreachLetter', () => {
  const sending = async () => {
    const { deps, leadId } = await setup();
    await deps.outreachLetters.save(anOutreachLetter({ leadId }));
    return { deps, leadId };
  };
  const input = {
    actor: owner,
    letterId: 'letter-1',
    language: 'es' as const,
    subject: 'Para el Colegio San José',
    body: 'Hola, Ana:\n\nEl plan School cuesta $6 por maestro al mes.',
  };

  it('sends the letter as edited, signed, and marks the lead contacted', async () => {
    const { deps, leadId } = await sending();
    const mailer = new FakeMailer();

    const sent = await new SendOutreachLetter({ ...deps, mailer }).execute(input);

    expect(sent.ok && sent.value.status).toBe('sent');
    expect(mailer.outbox).toEqual([
      expect.objectContaining({ to: 'ana@school.edu', subject: 'Para el Colegio San José' }),
    ]);
    expect(mailer.outbox[0]?.text).toContain('[es] Hola, Ana:');
    expect((await deps.leads.findById(leadId))?.status).toBe('contacted');
    expect(await new SendOutreachLetter({ ...deps, mailer }).execute(input)).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
  });

  it('refuses an empty letter, a failed send and anyone but a super admin', async () => {
    const { deps } = await sending();
    const send = (mailer: FakeMailer, overrides = {}) =>
      new SendOutreachLetter({ ...deps, mailer }).execute({ ...input, ...overrides });
    expect(await send(new FakeMailer(), { body: ' ' })).toEqual({
      ok: false,
      error: { field: 'body', code: 'required' },
    });
    expect(await send(new FakeMailer(), { subject: ' ' })).toEqual({
      ok: false,
      error: { field: 'subject', code: 'required' },
    });
    expect(await send(new FakeMailer({ reject: true }))).toEqual({
      ok: false,
      error: { code: 'email_failed' },
    });
    expect(await send(new FakeMailer(), { actor: teacher })).toEqual(forbidden);
  });

  it('dismisses a letter for super admins; the lead stays as it was', async () => {
    const { deps, leadId } = await sending();
    const dismiss = new DismissOutreachLetter(deps);
    expect(await dismiss.execute({ actor: teacher, letterId: 'letter-1' })).toEqual(forbidden);
    const done = await dismiss.execute({ actor: owner, letterId: 'letter-1' });
    expect(done.ok && done.value.status).toBe('dismissed');
    expect((await deps.leads.findById(leadId))?.status).toBe('new');
  });
});

describe('ListLeadOutreach', () => {
  it('gives super admins the newest letter of each lead shown', async () => {
    const { deps, leadId } = await setup();
    await deps.outreachLetters.save(anOutreachLetter({ leadId }));
    const listed = await new ListLeadOutreach(deps).execute({ actor: owner, leadIds: [leadId] });
    expect(listed.ok && listed.value.map((l) => l.id)).toEqual(['letter-1']);
    expect(await new ListLeadOutreach(deps).execute({ actor: teacher, leadIds: [leadId] })).toEqual(
      forbidden,
    );
  });
});
