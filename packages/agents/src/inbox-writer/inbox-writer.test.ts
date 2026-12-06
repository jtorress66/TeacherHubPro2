import { describe, expect, it } from 'vitest';
import { chatFacts } from '@thp/domain';
import type { InboxReplyRequest } from '@thp/ports';
import { FakeLlmClient } from '@thp/testing';
import { InboxReplyAgent, inboxSystemPrompt } from './inbox-writer.ts';

const request = (overrides: Partial<InboxReplyRequest> = {}): InboxReplyRequest => ({
  facts: chatFacts(),
  sender: 'lead',
  firstName: 'Ana',
  subject: 'Precio para nuestra escuela',
  body: '¿Cuánto cuesta el plan escolar para 12 maestros? ¿Funciona en español?',
  ...overrides,
});

const reply = (fields: Record<string, unknown> = {}) =>
  JSON.stringify({
    language: 'es',
    subject: 'Re: Precio para nuestra escuela',
    body: 'Hola, Ana:\n\nEl plan School cuesta $6 por maestro al mes, con un mínimo de 10 maestros. Toda la aplicación está en español.\n\n¿Le gustaría ver la demo de 5 minutos?',
    ...fields,
  });

describe('InboxReplyAgent', () => {
  it('drafts a reply in the email’s language from the facts, told only the first name', async () => {
    const llm = new FakeLlmClient().replyWith(reply());

    const draft = await new InboxReplyAgent(llm).draft(request());

    expect(draft).toEqual({
      ok: true,
      value: {
        language: 'es',
        subject: 'Re: Precio para nuestra escuela',
        body: expect.stringContaining('$6 por maestro') as string,
      },
    });
    const sent = llm.requests[0];
    expect(sent?.system).toBe(inboxSystemPrompt);
    const prompt = sent?.messages[0]?.content ?? '';
    expect(prompt).toContain('First name: Ana');
    expect(prompt).toContain('¿Cuánto cuesta el plan escolar para 12 maestros?');
    expect(prompt).toContain('"trialDays"');
    // The product facts come first and are the same for every email, so they are cached.
    expect(sent?.messages[0]?.stablePrefix).toContain('"trialDays"');
    expect(sent?.messages[0]?.stablePrefix).not.toContain('Ana');
    expect(prompt).not.toContain('@');
  });

  it('asks again when a price is not in the facts, and uses the corrected reply', async () => {
    const llm = new FakeLlmClient()
      .replyWith(reply({ body: 'Hola, Ana:\n\nPara su escuela el precio es $3 por maestro.' }))
      .replyWith(reply());

    const draft = await new InboxReplyAgent(llm).draft(request());

    expect(draft.ok).toBe(true);
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('$3');
  });

  it('accepts correct totals: a catalog price times a number of teachers, a month or a year', async () => {
    const llm = new FakeLlmClient().replyWith(
      reply({
        body: 'Hola, Ana:\n\nPara 15 maestros el plan School cuesta $90 al mes, o $1,080 al año.',
      }),
    );
    expect((await new InboxReplyAgent(llm).draft(request())).ok).toBe(true);
  });

  it('asks again for an amount that is no multiple of a catalog price', async () => {
    const bad = reply({ body: 'Hola, Ana:\n\nPara su escuela son $95 al mes.' });
    const llm = new FakeLlmClient().replyWith(bad).replyWith(bad);
    expect((await new InboxReplyAgent(llm).draft(request())).ok).toBe(false);
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('$95');
  });

  it('asks again for a price written without its $ sign', async () => {
    const bare = reply({
      body: 'Hola, Ana:\n\nEl plan School cuesta 6 por maestro al mes, o 1,080 al año para 15 maestros.',
    });
    const llm = new FakeLlmClient().replyWith(bare).replyWith(reply());
    expect((await new InboxReplyAgent(llm).draft(request())).ok).toBe(true);
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('$ sign');
  });

  it('checks amounts written with the sign after them, as French and German write them', async () => {
    const french = (body: string) => reply({ language: 'fr', subject: 'Re: Prix', body });
    const ask = (body: string) =>
      new InboxReplyAgent(
        new FakeLlmClient().replyWith(french(body)).replyWith(french(body)),
      ).draft(
        request({
          subject: 'Prix',
          body: 'Combien coûte le plan pour notre école et nos enseignants ?',
        }),
      );
    expect(
      (await ask('Bonjour Ana,\n\nLe plan École coûte 6 $ par enseignant et par mois.')).ok,
    ).toBe(true);
    expect(
      (await ask('Bonjour Ana,\n\nLe plan École coûte 7 $ par enseignant et par mois.')).ok,
    ).toBe(false);
  });

  it('refuses a reply that is signed, empty, in an unknown language or cut off', async () => {
    for (const bad of [
      reply({ body: 'Hola, Ana:\n\nGracias.\n\nJuan H. Torres' }),
      reply({ body: '  ' }),
      reply({ language: 'xx' }),
      'not json',
    ]) {
      const llm = new FakeLlmClient().replyWith(bad).replyWith(bad);
      expect(await new InboxReplyAgent(llm).draft(request())).toEqual({
        ok: false,
        error: { code: 'invalid_output' },
      });
    }
    const cut = new FakeLlmClient()
      .replyWith(reply(), 'max_tokens')
      .replyWith(reply(), 'max_tokens');
    expect((await new InboxReplyAgent(cut).draft(request())).ok).toBe(false);
  });

  it('refuses a reply in another language than the email', async () => {
    const english = reply({
      language: 'en',
      body: 'Hi Ana,\n\nThe School plan is $6 per teacher per month, with at least 10 teachers. The whole app is in Spanish too.',
    });
    const llm = new FakeLlmClient().replyWith(english).replyWith(english);
    expect((await new InboxReplyAgent(llm).draft(request())).ok).toBe(false);
  });

  it('accepts a Spanish reply whose few common words look like another language', async () => {
    const llm = new FakeLlmClient().replyWith(
      reply({
        body: 'Hola, Ana:\n\nGracias por escribirnos. Puede ver los planes y precios en la página de precios, y la prueba gratis no necesita tarjeta.\n\n¿Le gustaría ver la demo de 5 minutos?',
      }),
    );
    expect((await new InboxReplyAgent(llm).draft(request())).ok).toBe(true);
  });

  it('refuses an English reply to a Spanish email, whatever language it claims', async () => {
    const claimed = reply({
      body: 'Hi Ana,\n\nThanks for writing. The School plan is $6 per teacher per month, and the whole app is in Spanish too.',
    });
    const llm = new FakeLlmClient().replyWith(claimed).replyWith(claimed);
    expect((await new InboxReplyAgent(llm).draft(request())).ok).toBe(false);
  });

  it('starts the subject with Re: when the model leaves it out or leaves it blank', async () => {
    const llm = new FakeLlmClient().replyWith(reply({ subject: '' }));
    const draft = await new InboxReplyAgent(llm).draft(request());
    expect(draft.ok && draft.value.subject).toBe('Re: Precio para nuestra escuela');
  });
});
