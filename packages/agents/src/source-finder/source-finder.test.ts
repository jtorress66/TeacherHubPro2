import { describe, expect, it } from 'vitest';
import { trustedSourceDomains } from '@thp/domain';
import type { SourceRequest } from '@thp/ports';
import { FakeWebSearchClient } from '@thp/testing';
import { SourceAgent, sourceSystemPrompt } from './source-finder.ts';

const request = (overrides: Partial<SourceRequest> = {}): SourceRequest => ({
  topic: 'Photosynthesis',
  subject: 'science',
  grade: '4',
  language: 'en',
  content:
    '# Photosynthesis\n\n1. Plants make food from sunlight, water and carbon dioxide.\n2. Plants eat soil.',
  ...overrides,
});

const britannica = {
  url: 'https://www.britannica.com/science/photosynthesis',
  title: 'Photosynthesis | Britannica',
};

describe('SourceAgent', () => {
  it('searches only the trusted sites and lists the pages the search tool cited', async () => {
    const web = new FakeWebSearchClient().replyWith(
      JSON.stringify({ unconfirmed: ['Plants eat soil.'] }),
      [britannica, { url: 'https://www.random-blog.com/plants', title: 'A blog' }, britannica],
      2,
    );

    const found = await new SourceAgent(web).find(request());

    expect(found).toEqual({
      ok: true,
      value: {
        sources: [{ ...britannica, site: 'britannica.com' }],
        unconfirmed: ['Plants eat soil.'],
      },
    });
    const sent = web.requests[0];
    expect(sent?.system).toBe(sourceSystemPrompt);
    expect(sent?.allowedDomains).toEqual(trustedSourceDomains);
    expect(sent?.maxSearches).toBe(2);
    expect(sent?.prompt).toContain('Plants make food from sunlight');
    expect(sent?.prompt).toContain('Topic: Photosynthesis');
  });

  it('lists the returned pages the model names as supporting, never a link it typed itself', async () => {
    const nasa = { url: 'https://science.nasa.gov/photosynthesis', title: 'Photosynthesis | NASA' };
    const web = new FakeWebSearchClient().replyWith(
      JSON.stringify({
        supporting: [nasa.url, 'https://www.britannica.com/made-up-page', britannica.url],
        unconfirmed: [],
      }),
      [britannica],
      2,
      [britannica, nasa, { url: 'https://www.ck12.org/unused', title: 'Not named' }],
    );

    const found = await new SourceAgent(web).find(request());

    // The cited page first, then the named ones the search returned; the made-up link is dropped.
    expect(found.ok && found.value.sources).toEqual([
      { ...britannica, site: 'britannica.com' },
      { ...nasa, site: 'nasa.gov' },
    ]);
    expect(sourceSystemPrompt).toContain('"supporting"');
  });

  it('keeps at most five short unconfirmed statements and ignores anything else in the reply', async () => {
    const long = 'x'.repeat(400);
    const web = new FakeWebSearchClient().replyWith(
      `Here is what I found:\n${JSON.stringify({ unconfirmed: ['a', 'b', 'c', 'd', 'e', 'f', long, 7] })}`,
      [britannica],
    );
    const found = await new SourceAgent(web).find(request());
    expect(found.ok && found.value.unconfirmed).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('lists the sources even when the reply has no readable JSON, and says so when none were found', async () => {
    const noJson = new FakeWebSearchClient().replyWith('Everything checks out.', [britannica]);
    expect(await new SourceAgent(noJson).find(request())).toEqual({
      ok: true,
      value: { sources: [{ ...britannica, site: 'britannica.com' }], unconfirmed: [] },
    });
    const nothing = new FakeWebSearchClient().replyWith('{"unconfirmed": []}', []);
    expect(await new SourceAgent(nothing).find(request())).toEqual({
      ok: true,
      value: { sources: [], unconfirmed: [] },
    });
  });

  it('fails as ai_unavailable when the model or the search is down, or the reply was cut off', async () => {
    const down = new FakeWebSearchClient().failWith('unavailable');
    expect(await new SourceAgent(down).find(request())).toEqual({
      ok: false,
      error: { code: 'ai_unavailable' },
    });
    const refused = new FakeWebSearchClient().failWith('refused');
    expect((await new SourceAgent(refused).find(request())).ok).toBe(false);
  });

  it('sends a long piece of content cut to a reasonable length', async () => {
    const web = new FakeWebSearchClient().replyWith('{"unconfirmed":[]}', []);
    await new SourceAgent(web).find(request({ content: 'word '.repeat(5000) }));
    expect((web.requests[0]?.prompt.length ?? 0) < 9000).toBe(true);
  });
});
