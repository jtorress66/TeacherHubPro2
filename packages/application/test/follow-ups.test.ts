import { describe, expect, it } from 'vitest';
import type { Email, User } from '@thp/domain';
import { FakeMailer } from '@thp/testing';
import {
  CaptureLead,
  GetFollowUpSwitch,
  SendFollowUps,
  SetFollowUpSwitch,
  UnsubscribeFromFollowUps,
} from '../src/index.ts';
import { advanceDays, makeWorld, signedUp, type World } from './world.ts';

const send = (world: World, mailer = world.mailer) => new SendFollowUps({ ...world, mailer });

const contactLead = (world: World, email = 'pat@school.edu') =>
  new CaptureLead({ ...world, leadsNotifyEmail: null }).execute({
    name: 'Pat Rivera',
    email,
    organization: null,
    role: 'teacher',
    phone: null,
    interest: 'demo',
    source: 'contact',
    message: 'A demo, please.',
    locale: 'es',
    page: null,
  });

const subjects = (world: World) => world.mailer.outbox.map((m) => `${m.to} ${m.subject}`);

describe('SendFollowUps', () => {
  it('sends nothing while the switch is off', async () => {
    const world = makeWorld();
    await contactLead(world);

    expect(await send(world).execute()).toBe(0);
    expect(world.mailer.outbox).toEqual([]);
  });

  it('thanks a website lead in their language, with links to the demo, free tools and pricing', async () => {
    const world = makeWorld();
    await world.followUpSwitch.set(true);
    await contactLead(world);

    expect(await send(world).execute()).toBe(1);
    expect(subjects(world)).toEqual(['pat@school.edu [es] lead_thanks Pat']);
    const text = world.mailer.outbox[0]?.text ?? '';
    expect(text).toContain('https://app.teacherhub.test/es/demo');
    expect(text).toContain('https://app.teacherhub.test/es/free-tools');
    expect(text).toContain('https://app.teacherhub.test/es/pricing');
    expect(text).not.toContain('unsubscribe');
    // Once is enough.
    expect(await send(world).execute()).toBe(0);
  });

  it('follows up on day 4 with an unsubscribe link that stops the next check-ins', async () => {
    const world = makeWorld();
    await world.followUpSwitch.set(true);
    await contactLead(world);
    await send(world).execute();
    advanceDays(world, 4);

    expect(await send(world).execute()).toBe(1);
    expect(subjects(world).at(-1)).toBe('pat@school.edu [es] lead_follow_up Pat');
    const link = /https:\/\/app\.teacherhub\.test\/es\/unsubscribe\?token=(\S+)/u.exec(
      world.mailer.outbox.at(-1)?.text ?? '',
    );
    expect(link).not.toBeNull();
    // Only the hash of the link's token is kept.
    expect(world.followUps.rows.at(-1)?.unsubscribeTokenHash).toBe(
      await world.tokenHasher.hash(link?.[1] ?? ''),
    );

    const unsubscribe = new UnsubscribeFromFollowUps(world);
    expect(await unsubscribe.execute({ token: link?.[1] ?? '' })).toEqual({
      ok: true,
      value: true,
    });
    expect(await world.emailOptOuts.has('pat@school.edu' as Email)).toBe(true);
    expect(await unsubscribe.execute({ token: 'made-up' })).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
  });

  it('welcomes a new account and checks in on day 2 of the trial', async () => {
    const world = makeWorld();
    await world.followUpSwitch.set(true);
    await signedUp(world);

    expect(await send(world).execute()).toBe(1);
    expect(subjects(world)).toEqual(['ana@school.edu [es] welcome Ana']);
    // Prices come from the plan catalog, never from the email's text.
    expect(world.mailer.outbox[0]?.text).toContain('$9.99 $79 $6/10 $4/100');
    expect(world.mailer.outbox[0]?.text).toContain('https://app.teacherhub.test/es/privacy');
    advanceDays(world, 2);
    expect(await send(world).execute()).toBe(1);
    expect(subjects(world).at(-1)).toBe('ana@school.edu [es] trial_check_in Ana');
    expect(world.mailer.outbox.at(-1)?.text).toContain('https://app.teacherhub.test/es/help');
  });

  it('moves a website lead who signs up to the account emails, without thanking twice', async () => {
    const world = makeWorld();
    await world.followUpSwitch.set(true);
    await contactLead(world, 'ana@school.edu');
    await signedUp(world);

    expect(await send(world).execute()).toBe(1);
    expect(subjects(world)).toEqual(['ana@school.edu [es] welcome Ana']);
  });

  it('asks how the trial went 2 days after it ends, with a link to choose a plan', async () => {
    const world = makeWorld();
    await world.followUpSwitch.set(true);
    await signedUp(world);
    await send(world).execute();
    advanceDays(world, 2);
    await send(world).execute();
    advanceDays(world, 7);

    expect(await send(world).execute()).toBe(1);
    expect(subjects(world).at(-1)).toBe('ana@school.edu [es] after_trial Ana');
    expect(world.mailer.outbox.at(-1)?.text).toContain(
      'https://app.teacherhub.test/es/app/billing',
    );
  });

  it('tries again next time when the mailer refuses, without recording the email', async () => {
    const world = makeWorld();
    await world.followUpSwitch.set(true);
    await contactLead(world);

    expect(await send(world, new FakeMailer({ reject: true })).execute()).toBe(0);
    expect(world.followUps.rows).toEqual([]);
    expect(await send(world).execute()).toBe(1);
  });

  it('leaves out leads older than 15 days', async () => {
    const world = makeWorld();
    await contactLead(world);
    advanceDays(world, 16);
    await world.followUpSwitch.set(true);

    expect(await send(world).execute()).toBe(0);
  });
});

describe('the automatic emails switch', () => {
  it('is for super admins only, and starts off', async () => {
    const world = makeWorld();
    const { user } = await signedUp(world);
    const root: User = { ...user, role: 'super_admin' };

    expect(await new GetFollowUpSwitch(world).execute({ actor: root })).toEqual({
      ok: true,
      value: false,
    });
    expect(await new SetFollowUpSwitch(world).execute({ actor: root, on: true })).toEqual({
      ok: true,
      value: true,
    });
    expect(await world.followUpSwitch.isOn()).toBe(true);
    expect(await new SetFollowUpSwitch(world).execute({ actor: user, on: false })).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    });
    expect((await new GetFollowUpSwitch(world).execute({ actor: user })).ok).toBe(false);
    expect(await world.followUpSwitch.isOn()).toBe(true);
  });
});
