import type { Result } from '@thp/domain';
import type { LlmError, WebSearchClient, WebSearchRequest, WebSearchResponse } from '@thp/ports';
import { formatUsage } from './usage-reporting-llm-client.ts';

/**
 * Wraps the web search and reports each search: how many searches and tokens it used, or why it
 * failed. Numbers and the service's own error only, never the request or the reply.
 */
export class ReportingWebSearchClient implements WebSearchClient {
  constructor(
    private readonly inner: WebSearchClient,
    private readonly report: (line: string) => void,
  ) {}

  async search(request: WebSearchRequest): Promise<Result<WebSearchResponse, LlmError>> {
    const reply = await this.inner.search(request);
    if (reply.ok) {
      const { searches, usage } = reply.value;
      const tokens = usage === undefined ? '' : `; ${formatUsage(usage)}`;
      this.report(`Web search: ${String(searches)} searches${tokens}`);
    } else {
      const { code, detail } = reply.error;
      this.report(`Web search failed: ${code}${detail === undefined ? '' : ` (${detail})`}`);
    }
    return reply;
  }
}
