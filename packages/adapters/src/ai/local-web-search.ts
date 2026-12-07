import { ok, type Result } from '@thp/domain';
import type { LlmError, WebSearchClient, WebSearchRequest, WebSearchResponse } from '@thp/ports';

/** Sites that fit any school topic, tried first, with the names they go by. */
const preferredSites: Readonly<Record<string, string>> = {
  'britannica.com': 'Britannica',
  'khanacademy.org': 'Khan Academy',
};

/**
 * A free stand-in for web search during development and tests: two encyclopedia-style pages
 * about the prompt's topic, on Britannica and Khan Academy when they are allowed (otherwise the
 * first allowed sites), and nothing left unconfirmed.
 */
export class LocalWebSearchClient implements WebSearchClient {
  search(request: WebSearchRequest): Promise<Result<WebSearchResponse, LlmError>> {
    const topic = /^Topic: (.*)$/mu.exec(request.prompt)?.[1]?.trim() ?? 'topic';
    const slug = encodeURIComponent(topic.toLowerCase().replace(/\s+/gu, '-'));
    const preferred = request.allowedDomains.filter((d) => d in preferredSites);
    const others = request.allowedDomains.filter((d) => !(d in preferredSites));
    const citations = [...preferred, ...others].slice(0, 2).map((domain) => ({
      url: `https://www.${domain}/${slug}`,
      title: `${topic} | ${preferredSites[domain] ?? domain}`,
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
