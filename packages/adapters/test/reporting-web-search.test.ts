import { describe, expect, it } from 'vitest';
import { err, ok } from '@thp/domain';
import type { WebSearchClient, WebSearchResponse } from '@thp/ports';
import { ReportingWebSearchClient } from '../src/ai/reporting-web-search.ts';

const request = {
  system: 'S',
  prompt: 'Topic: Fractions',
  allowedDomains: ['britannica.com'],
  maxSearches: 2,
  maxTokens: 100,
};
const found: WebSearchResponse = {
  text: 'secret answer',
  citations: [],
  results: [],
  searches: 2,
  stopReason: 'end',
  usage: { inputTokens: 900, outputTokens: 80, cacheReadTokens: 0, cacheWriteTokens: 0 },
};

const reporting = (inner: WebSearchClient) => {
  const lines: string[] = [];
  return { client: new ReportingWebSearchClient(inner, (line) => lines.push(line)), lines };
};

describe('ReportingWebSearchClient', () => {
  it('passes a reply through and reports its searches and token counts, nothing else', async () => {
    const { client, lines } = reporting({ search: () => Promise.resolve(ok(found)) });
    expect(await client.search(request)).toEqual(ok(found));
    expect(lines).toEqual([
      'Web search: 2 searches; LLM usage: input 900, cache read 0, cache write 0, output 80 (0% of input from cache)',
    ]);
  });

  it('reports why a search failed, so a broken search is never silent', async () => {
    const failure = err({
      code: 'invalid_request' as const,
      detail: '400 invalid_request_error: Web search is not enabled.',
    });
    const { client, lines } = reporting({ search: () => Promise.resolve(failure) });
    expect(await client.search(request)).toEqual(failure);
    expect(lines).toEqual([
      'Web search failed: invalid_request (400 invalid_request_error: Web search is not enabled.)',
    ]);
  });

  it('reports a failure without a reason by its code alone', async () => {
    const { client, lines } = reporting({
      search: () => Promise.resolve(err({ code: 'unavailable' as const })),
    });
    await client.search(request);
    expect(lines).toEqual(['Web search failed: unavailable']);
    expect(lines.join('')).not.toContain(request.prompt);
  });
});
