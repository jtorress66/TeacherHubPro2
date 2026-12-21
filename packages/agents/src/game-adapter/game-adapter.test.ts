import { describe, expect, it } from 'vitest';
import type { GameAdaptationRequest } from '@thp/ports';
import { FakeLlmClient } from '@thp/testing';
import { supportGuidance } from '../drafting/supports.ts';
import { GameAdapter, gameAdapterSystemPrompt, reviewGameAdaptation } from './game-adapter.ts';

const request: GameAdaptationRequest = {
  title: 'Planets',
  areas: ['reading', 'attention'],
  language: 'en',
  text: {
    kind: 'questions',
    items: [
      { index: 0, text: 'Which planet is closest to the Sun?', options: ['Mercury', 'Venus'] },
      { index: 1, text: 'Name the red planet.', options: [] },
    ],
  },
};

const good = {
  items: [
    { index: 0, text: 'Which **planet** is nearest to the Sun?', options: ['Mercury', 'Venus'] },
    { index: 1, text: 'Write the name of the **red** planet.', options: [] },
  ],
};
const reply = (value: unknown) => JSON.stringify(value);
const review = (value: unknown, sent: GameAdaptationRequest = request) =>
  reviewGameAdaptation({ text: reply(value), stopReason: 'end' }, sent);

describe('the game adapter', () => {
  it('sends the kind, the wording and the areas’ guidance only, with fixed rules first', async () => {
    const llm = new FakeLlmClient().replyWith(reply(good));
    const result = await new GameAdapter(llm).adapt(request);

    expect(result).toEqual({ ok: true, value: good });
    const [sent] = llm.requests;
    expect(sent?.system).toBe(gameAdapterSystemPrompt);
    expect(gameAdapterSystemPrompt).toContain('never easier to pass');
    expect(gameAdapterSystemPrompt).toContain('Never name, mention or hint at');
    expect(gameAdapterSystemPrompt).toContain('___');
    const prompt = sent?.messages[0];
    expect(prompt?.stablePrefix).toContain(supportGuidance(['reading', 'attention']));
    expect(prompt?.stablePrefix).not.toContain('Planets');
    expect(prompt?.content).toContain('Which planet is closest to the Sun?');
    expect(prompt?.content).toContain('"Planets"');
    expect(prompt?.content).toContain('questions');
  });

  it('accepts a version that keeps every item and choice in place', () => {
    expect(review(good)).toEqual({ ok: true, value: good });
  });

  it('asks again, saying why, when the reply changes the items or choices', () => {
    const [first, second] = good.items;
    expect(review({ items: [first] })).toEqual({
      ok: false,
      error: expect.stringContaining('every item') as string,
    });
    expect(review({ items: [{ ...first, options: ['Mercury'] }, second] })).toEqual({
      ok: false,
      error: expect.stringContaining('same number of choices') as string,
    });
    expect(review({ items: [{ ...first, options: 'Mercury' }, second] })).toEqual({
      ok: false,
      error: expect.stringContaining('same number of choices') as string,
    });
    expect(review({ items: [{ ...first, text: 7 }, second] })).toEqual({
      ok: false,
      error: expect.stringContaining('needs text') as string,
    });
    expect(review({ items: [{ ...first, index: '0' }, second] })).toEqual({
      ok: false,
      error: expect.stringContaining('every item') as string,
    });
  });

  it('asks again when a sentence loses its one blank, or the reply names a condition', () => {
    const sentences: GameAdaptationRequest = {
      ...request,
      text: {
        kind: 'sentences',
        items: [
          { index: 0, text: 'The Sun is a ___.', options: [] },
          { index: 1, text: 'Mars is the ___ planet.', options: [] },
        ],
      },
    };
    expect(
      review(
        {
          items: [
            { index: 0, text: 'The Sun is a star.', options: [] },
            { index: 1, text: 'Mars is the ___ planet.', options: [] },
          ],
        },
        sentences,
      ),
    ).toEqual({ ok: false, error: expect.stringContaining('___') as string });
    const [first, second] = good.items;
    expect(
      review({ items: [first, { ...second, text: 'For students with ADHD: name it.' }] }),
    ).toEqual({ ok: false, error: expect.stringContaining('condition') as string });
  });

  it('asks again when the reply is not the JSON asked for, or was cut off', () => {
    expect(reviewGameAdaptation({ text: 'Sure!', stopReason: 'end' }, request).ok).toBe(false);
    expect(reviewGameAdaptation({ text: reply(good), stopReason: 'max_tokens' }, request).ok).toBe(
      false,
    );
    expect(review({ items: 'none' }).ok).toBe(false);
  });

  it('gives up with invalid_output after the retries fail', async () => {
    const llm = new FakeLlmClient();
    for (let n = 0; n < 4; n += 1) llm.replyWith('not json');
    expect(await new GameAdapter(llm).adapt(request)).toEqual({
      ok: false,
      error: { code: 'invalid_output' },
    });
  });
});
