import { describe, expect, it } from 'vitest';
import type { BriefRequest } from '@thp/ports';
import { aBusinessSnapshot, FakeLlmClient, unwrap } from '@thp/testing';
import { BriefWriter, briefSystemPrompt, inventedNumbers } from './brief-writer.ts';

const request: BriefRequest = {
  language: 'es',
  snapshot: aBusinessSnapshot({
    lastDay: { signups: 3, newSchools: 2, sampleSchools: 1, leads: 1, applications: 0, chats: 4 },
    lastWeek: {
      signups: 12,
      newSchools: 5,
      sampleSchools: 3,
      leads: 6,
      applications: 2,
      chats: 30,
    },
    totals: { schools: 40, teachers: 95 },
    subscriptions: { trialing: 9, active: 31, past_due: 1, canceled: 2, expired: 4 },
    trialsEndingSoon: 5,
    quotesWaiting: 2,
    newLeads: [
      {
        organization: 'Colegio San Juan',
        role: 'principal',
        interest: 'school',
        score: 'high',
        source: 'contact',
      },
    ],
    chatQuestions: ['Does it grade essays?'],
  }),
  seo: [],
};

const seo: BriefRequest['seo'] = [
  {
    source: 'google',
    sample: false,
    last28Days: { clicks: 120, impressions: 4000, averagePosition: 14.3 },
    changePercent: { clicks: 20, impressions: -20 },
    almostPageOne: [{ search: 'plan de clases', position: 9.4, impressions: 900 }],
  },
];

const good = {
  summary: 'Ayer se registraron 3 maestros y 2 escuelas nuevas. 5 pruebas terminan esta semana.',
  actions: [
    {
      title: 'Escribir al Colegio San Juan',
      why: 'Es un contacto de prioridad alta.',
      target: 'leads',
    },
    {
      title: 'Revisar el pago atrasado',
      why: 'Hay 1 suscripción con pago atrasado.',
      target: 'schools',
    },
  ],
};

describe('BriefWriter', () => {
  it('sends the numbers in a fixed system prompt, asking for the owner’s language', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(good));
    await new BriefWriter(llm).write(request);

    const [sent] = llm.requests;
    const prompt = sent?.messages[0]?.content ?? '';
    expect(sent?.system).toBe(briefSystemPrompt);
    expect(sent?.system).toMatch(/never invent/i);
    expect(sent?.system).toMatch(/suggest/i);
    expect(prompt).toContain('Spanish (español)');
    expect(prompt).toContain('Colegio San Juan');
    expect(prompt.startsWith(sent?.messages[0]?.stablePrefix ?? '-')).toBe(true);
  });

  it('returns the summary and the suggested actions', async () => {
    const llm = new FakeLlmClient().replyWith(`\`\`\`json\n${JSON.stringify(good)}\n\`\`\``);
    const draft = unwrap(await new BriefWriter(llm).write(request));
    expect(draft.summary).toBe(good.summary);
    expect(draft.actions).toEqual(good.actions);
  });

  it('asks again when the reply invents a number, and gives up after two tries', async () => {
    const invented = { ...good, summary: 'Ayer se registraron 250 maestros.' };
    const llm = new FakeLlmClient()
      .replyWith(JSON.stringify(invented))
      .replyWith(JSON.stringify(invented));
    const result = await new BriefWriter(llm).write(request);
    expect(result).toEqual({ ok: false, error: { code: 'invalid_output' } });
    expect(llm.requests[1]?.messages.at(-1)?.content).toMatch(/250/);
  });

  it('accepts a corrected reply on the second try', async () => {
    const llm = new FakeLlmClient().replyWith('not json').replyWith(JSON.stringify(good));
    expect(unwrap(await new BriefWriter(llm).write(request)).summary).toBe(good.summary);
  });

  it('turns down actions on an unknown page, or too many of them', async () => {
    const unknown = { ...good, actions: [{ title: 'Call', why: 'x', target: 'phone' }] };
    const tooMany = { ...good, actions: Array.from({ length: 6 }, () => good.actions[0]) };
    for (const bad of [unknown, tooMany]) {
      const llm = new FakeLlmClient().replyWith(JSON.stringify(bad)).replyWith(JSON.stringify(bad));
      expect((await new BriefWriter(llm).write(request)).ok).toBe(false);
    }
  });

  it('reports the AI being unavailable', async () => {
    const llm = new FakeLlmClient().failWith('unavailable');
    expect(await new BriefWriter(llm).write(request)).toEqual({
      ok: false,
      error: { code: 'ai_unavailable' },
    });
  });
});

describe('the brief’s search numbers', () => {
  it('sends each search engine’s numbers and explains them', async () => {
    const llm = new FakeLlmClient().replyWith(JSON.stringify(good));
    await new BriefWriter(llm).write({ ...request, seo });
    const [sent] = llm.requests;
    const prompt = sent?.messages[0]?.content ?? '';
    expect(sent?.messages[0]?.stablePrefix).toContain('almostPageOne');
    expect(prompt).toContain('plan de clases');
  });

  it('accepts a brief that quotes them and points to the SEO page', async () => {
    const reply = {
      summary:
        'Google trajo 120 clics en 28 días, 20% más. "plan de clases" está en la posición 9.4.',
      actions: [
        { title: 'Mejorar "plan de clases"', why: 'Tiene 900 impresiones.', target: 'seo' },
      ],
    };
    const llm = new FakeLlmClient().replyWith(JSON.stringify(reply));
    const draft = unwrap(await new BriefWriter(llm).write({ ...request, seo }));
    expect(draft.actions[0]?.target).toBe('seo');
  });
});

describe('inventedNumbers', () => {
  it('allows numbers from the data and the periods it covers, and flags the rest', () => {
    expect(inventedNumbers(['3 sign-ups in 24 hours, 12 in 7 days'], request.snapshot)).toEqual([]);
    expect(inventedNumbers(['Revenue grew 40%, 250 visits'], request.snapshot)).toEqual(['250']);
  });

  it('knows the blog’s numbers: drafts waiting and when the next post goes out', () => {
    const snapshot = {
      ...request.snapshot,
      blog: { draftsWaiting: 3, nextPostAt: '2026-12-08 07:00' },
    };
    expect(
      inventedNumbers(['3 blog drafts wait; the next post goes out at 07:00 on the 8th'], snapshot),
    ).toEqual([]);
    expect(
      inventedNumbers(['3 blog drafts wait; the next goes out 2026-12-08 07:00'], snapshot),
    ).toEqual([]);
  });
});
