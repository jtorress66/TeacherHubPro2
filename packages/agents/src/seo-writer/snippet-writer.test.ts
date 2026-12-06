import { describe, expect, it } from 'vitest';
import { chatFacts, type BlogPostId, type SnippetCandidate } from '@thp/domain';
import { FakeLlmClient } from '@thp/testing';
import { SnippetAgent, snippetSystemPrompt } from './snippet-writer.ts';

const facts = chatFacts();

const candidate = (overrides: Partial<SnippetCandidate> = {}): SnippetCandidate => ({
  postId: 'p1' as BlogPostId,
  locale: 'en',
  path: '/en/blog/plan-a-week',
  title: 'Planning',
  description: 'How to plan.',
  excerpt: 'Pick one goal for the week, then plan each day around it.',
  reasons: ['title_short', 'description_short'],
  search: { impressions: 300, clicks: 2, position: 7.5 },
  ...overrides,
});

const fix = (overrides: Record<string, string> = {}) => ({
  id: 'p1/en',
  title: 'How to plan a week of lessons around one clear goal',
  description:
    'Pick one goal for the week and plan each day around it, with a simple routine you can use on Monday.',
  why: 'Names the task teachers search for and what they get.',
  ...overrides,
});

const reply = (...fixes: object[]) => JSON.stringify({ fixes });

describe('SnippetAgent', () => {
  it('drafts a title, description and reason for each post, from what the post says', async () => {
    const llm = new FakeLlmClient().replyWith(reply(fix()));

    const drafts = await new SnippetAgent(llm).write({ candidates: [candidate()], facts });

    expect(drafts).toEqual({
      ok: true,
      value: [
        {
          postId: 'p1',
          locale: 'en',
          title: fix().title,
          description: fix().description,
          why: fix().why,
        },
      ],
    });
    const request = llm.requests[0];
    expect(request?.system).toBe(snippetSystemPrompt);
    const prompt = request?.messages[0]?.content ?? '';
    expect(prompt).toContain('"reasons":["title_short","description_short"]');
    expect(prompt).toContain('Pick one goal for the week');
    expect(prompt).toContain('"google28Days":{"impressions":300,"clicks":2,"position":7.5}');
    // Only the post goes to the model: no address book, no people.
    expect(prompt).not.toContain('@');
  });

  it('drops a fix that does not fit, is in the wrong language or states a price', async () => {
    const candidates = [
      candidate(),
      candidate({ postId: 'p2' as BlogPostId, locale: 'es' }),
      candidate({ postId: 'p3' as BlogPostId }),
      candidate({ postId: 'p4' as BlogPostId }),
    ];
    const llm = new FakeLlmClient().replyWith(
      reply(
        fix(),
        fix({ id: 'p2/es' }),
        fix({ id: 'p3/en', title: 'Too short' }),
        fix({
          id: 'p4/en',
          description:
            'Plan a whole week of lessons around one goal for only $1.99 a month, with a routine for Monday.',
        }),
        fix({ id: 'made-up/en' }),
      ),
    );

    const drafts = await new SnippetAgent(llm).write({ candidates, facts });

    expect(drafts.ok && drafts.value.map((d) => d.postId)).toEqual(['p1']);
  });

  it('asks once more, naming the problems, when no fix can be used', async () => {
    const llm = new FakeLlmClient()
      .replyWith(reply(fix({ title: 'Too short' })))
      .replyWith(reply(fix()));

    const drafts = await new SnippetAgent(llm).write({ candidates: [candidate()], facts });

    expect(drafts.ok && drafts.value).toHaveLength(1);
    expect(llm.requests[1]?.messages.at(-1)?.content).toContain(
      '"p1/en": Keep the title between 30 and 60 characters.',
    );
  });

  it('refuses a fix that changes nothing', async () => {
    const same = candidate({ title: fix().title, description: fix().description });
    const llm = new FakeLlmClient().replyWith(reply(fix())).replyWith(reply(fix()));

    expect(await new SnippetAgent(llm).write({ candidates: [same], facts })).toEqual({
      ok: false,
      error: { code: 'invalid_output' },
    });
  });

  it('leaves room for a full reply, even for one post (real Claude was cut off at 600 tokens)', async () => {
    const llm = new FakeLlmClient().replyWith(reply(fix()));
    await new SnippetAgent(llm).write({ candidates: [candidate()], facts });
    expect(llm.requests[0]?.maxTokens).toBeGreaterThanOrEqual(2000);
  });

  it('asks nothing when there is nothing to fix', async () => {
    const llm = new FakeLlmClient();
    expect(await new SnippetAgent(llm).write({ candidates: [], facts })).toEqual({
      ok: true,
      value: [],
    });
    expect(llm.requests).toEqual([]);
  });
});
