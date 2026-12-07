import { describe, expect, it } from 'vitest';
import { chatFacts } from '@thp/domain';
import type { OutreachRequest } from '@thp/ports';
import { FakeLlmClient } from '@thp/testing';
import { OutreachAgent, outreachSystemPrompt } from './outreach-writer.ts';

const request = (overrides: Partial<OutreachRequest> = {}): OutreachRequest => ({
  facts: chatFacts(),
  language: 'es',
  firstName: 'Ana',
  organization: 'Colegio San José',
  role: 'principal',
  interest: 'school',
  ...overrides,
});

const spanish =
  'Hola, Ana:\n\nGracias por su interés en TeacherHubPro para el Colegio San José. El plan School cuesta $6 por maestro al mes, con un mínimo de 10 maestros, e incluye planificación, asistencia y libro de notas en un solo lugar.\n\n¿Le gustaría una llamada de 20 minutos esta semana para ver cómo funcionaría en su escuela?';

const reply = (fields: Record<string, unknown> = {}) =>
  JSON.stringify({ subject: 'TeacherHubPro para el Colegio San José', body: spanish, ...fields });

describe('OutreachAgent', () => {
  it('drafts a letter in the lead’s language, told only their first name, school, role and interest', async () => {
    const llm = new FakeLlmClient().replyWith(reply());

    const draft = await new OutreachAgent(llm).draft(request());

    expect(draft).toEqual({
      ok: true,
      value: { subject: 'TeacherHubPro para el Colegio San José', body: spanish },
    });
    const sent = llm.requests[0];
    expect(sent?.system).toBe(outreachSystemPrompt);
    const prompt = sent?.messages[0]?.content ?? '';
    expect(prompt).toContain('First name: Ana');
    expect(prompt).toContain('Colegio San José');
    expect(prompt).toContain('Write in Spanish');
    expect(sent?.messages[0]?.stablePrefix).toContain('"trialDays"');
    expect(prompt).not.toContain('@');
  });

  it('asks again for a price not in the facts, a price without $, a signature or the wrong language', async () => {
    for (const bad of [
      reply({ body: spanish.replace('$6', '$5') }),
      reply({ body: spanish.replace('$6', '6') }),
      reply({ body: `${spanish}\n\nJuan H. Torres` }),
      reply({
        body: 'Hi Ana,\n\nThanks for your interest in TeacherHubPro for your school. The School plan is $6 per teacher per month, with at least 10 teachers, and includes planning, attendance and the gradebook.',
      }),
      reply({ subject: '' }),
      'not json',
    ]) {
      const llm = new FakeLlmClient().replyWith(bad).replyWith(bad);
      expect((await new OutreachAgent(llm).draft(request())).ok, bad).toBe(false);
    }
  });

  it('uses a corrected reply', async () => {
    const llm = new FakeLlmClient().replyWith(reply({ body: '' })).replyWith(reply());
    expect((await new OutreachAgent(llm).draft(request())).ok).toBe(true);
  });

  it('writes to someone without a name or organization, and refuses a cut-off or long letter', async () => {
    const llm = new FakeLlmClient().replyWith(reply());
    await new OutreachAgent(llm).draft(request({ firstName: '', organization: null }));
    const prompt = llm.requests[0]?.messages[0]?.content ?? '';
    expect(prompt).toContain('First name: (unknown)');
    expect(prompt).toContain('Organization: (not given)');

    const cut = new FakeLlmClient()
      .replyWith(reply(), 'max_tokens')
      .replyWith(reply(), 'max_tokens');
    expect((await new OutreachAgent(cut).draft(request())).ok).toBe(false);
    const long = reply({ body: `${spanish} ${'palabra '.repeat(400)}` });
    const tooLong = new FakeLlmClient().replyWith(long).replyWith(long);
    expect((await new OutreachAgent(tooLong).draft(request())).ok).toBe(false);
  });
});
