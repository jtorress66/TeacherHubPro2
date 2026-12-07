import { describe, expect, it } from 'vitest';
import { chatFacts, type BlogPostId, type SocialSource } from '@thp/domain';
import { FakeLlmClient } from '@thp/testing';
import { SocialAgent, socialSystemPrompt } from './social-writer.ts';

const facts = chatFacts();

const source = (overrides: Partial<SocialSource> = {}): SocialSource => ({
  postId: 'p1' as BlogPostId,
  locale: 'en',
  path: '/en/blog/plan-a-week',
  title: 'Plan a week of lessons around one goal',
  description: 'A practical way to plan a full week of lessons in one sitting.',
  excerpt: 'Pick one goal for the week, then plan each day around it in 5 steps.',
  ...overrides,
});

const linkedin =
  'Planning a whole week of lessons gets easier when everything starts from one clear goal. Our new article walks through it in 5 steps, from choosing the goal to planning each day around it. #teachers #lessonplanning';
const youtube =
  'New on the blog: plan a full week of lessons around one clear goal, in 5 simple steps you can use on Monday.';
const spanishLinkedin =
  'Planificar una semana de clases es más fácil cuando todo parte de una meta clara. Nuestro nuevo artículo explica cómo elegir la meta y planificar cada día alrededor de ella, paso a paso. #maestros #planificación';
const spanishYoutube =
  'Nuevo en el blog: cómo planificar una semana de clases alrededor de una meta clara, paso a paso.';

const reply = (...posts: object[]) => JSON.stringify({ posts });
const item = (id: string, channel: string, text: string) => ({ id, channel, text });

describe('SocialAgent', () => {
  it('drafts a LinkedIn and a YouTube post for each post version, from what the post says', async () => {
    const llm = new FakeLlmClient().replyWith(
      reply(item('p1/en', 'linkedin', linkedin), item('p1/en', 'youtube', youtube)),
    );

    const drafts = await new SocialAgent(llm).write({ sources: [source()], facts });

    expect(drafts).toEqual({
      ok: true,
      value: [
        { postId: 'p1', locale: 'en', channel: 'linkedin', text: linkedin },
        { postId: 'p1', locale: 'en', channel: 'youtube', text: youtube },
      ],
    });
    const request = llm.requests[0];
    expect(request?.system).toBe(socialSystemPrompt);
    const prompt = request?.messages[0]?.content ?? '';
    expect(prompt).toContain('Pick one goal for the week');
    expect(prompt).toContain('"id":"p1/en"');
  });

  it('drops a draft in the wrong language, with a link, an invented number or an unknown id', async () => {
    const sources = [source(), source({ locale: 'es', path: '/es/blog/planificar' })];
    const llm = new FakeLlmClient().replyWith(
      reply(
        item('p1/en', 'linkedin', linkedin),
        item('p1/en', 'youtube', `${youtube} https://teacherhubpro.com`),
        item('p1/es', 'linkedin', linkedin),
        item('p1/es', 'youtube', spanishYoutube.replace('paso a paso', 'en 12 pasos')),
        item('p9/en', 'linkedin', linkedin),
      ),
    );

    const drafts = await new SocialAgent(llm).write({ sources, facts });

    expect(drafts.ok && drafts.value.map((d) => `${d.locale}/${d.channel}`)).toEqual([
      'en/linkedin',
    ]);
  });

  it('asks once more, naming the problems, when no draft can be used', async () => {
    const llm = new FakeLlmClient()
      .replyWith(reply(item('p1/es', 'linkedin', 'Muy corto.')))
      .replyWith(
        reply(item('p1/es', 'linkedin', spanishLinkedin), item('p1/es', 'youtube', spanishYoutube)),
      );

    const drafts = await new SocialAgent(llm).write({
      sources: [source({ locale: 'es' })],
      facts,
    });

    expect(drafts.ok && drafts.value).toHaveLength(2);
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain('between 150 and 1300');
  });

  it('refuses an unknown network, a price, a repeat, a cut-off reply and one that is not JSON', async () => {
    const llm = new FakeLlmClient().replyWith(
      reply(
        item('p1/en', 'tiktok', linkedin),
        item('p1/en', 'youtube', `${youtube} Only $6 a month.`),
        item('p1/en', 'linkedin', linkedin),
        item('p1/en', 'linkedin', `${linkedin} Again.`),
      ),
    );
    const drafts = await new SocialAgent(llm).write({ sources: [source()], facts });
    expect(drafts.ok && drafts.value.map((d) => d.channel)).toEqual(['linkedin']);

    for (const [text, stop] of [
      ['not json', 'end'],
      [reply(item('p1/en', 'linkedin', linkedin)), 'max_tokens'],
      [reply(item('p9/en', 'linkedin', linkedin)), 'end'],
    ] as const) {
      const failing = new FakeLlmClient().replyWith(text, stop).replyWith(text, stop);
      expect((await new SocialAgent(failing).write({ sources: [source()], facts })).ok).toBe(false);
    }
  });

  it('asks nothing when there is nothing to share', async () => {
    const llm = new FakeLlmClient();
    expect(await new SocialAgent(llm).write({ sources: [], facts })).toEqual({
      ok: true,
      value: [],
    });
    expect(llm.requests).toEqual([]);
  });
});
