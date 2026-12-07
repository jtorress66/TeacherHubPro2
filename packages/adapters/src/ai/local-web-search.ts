import { ok, type Result } from '@thp/domain';
import type { LlmError, WebSearchClient, WebSearchRequest, WebSearchResponse } from '@thp/ports';

/**
 * A free stand-in for web search during development and tests: two encyclopedia-style pages
 * about the prompt's topic on the first two allowed sites, and nothing left unconfirmed.
 */
export class LocalWebSearchClient implements WebSearchClient {
  search(request: WebSearchRequest): Promise<Result<WebSearchResponse, LlmError>> {
    const topic = /^Topic: (.*)$/mu.exec(request.prompt)?.[1]?.trim() ?? 'topic';
    const slug = encodeURIComponent(topic.toLowerCase().replace(/\s+/gu, '-'));
    const citations = request.allowedDomains.slice(0, 2).map((domain) => ({
      url: `https://www.${domain}/${slug}`,
      title: `${topic} | ${domain}`,
    }));
    return Promise.resolve(
      ok({
        text: '{"unconfirmed": []}',
        citations,
        results: citations,
        searches: 1,
        stopReason: 'end',
      }),
    );
  }
}
