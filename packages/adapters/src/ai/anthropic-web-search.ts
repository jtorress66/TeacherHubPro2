import Anthropic from '@anthropic-ai/sdk';
import { err, ok, type Result } from '@thp/domain';
import type {
  LlmError,
  WebCitation,
  WebSearchClient,
  WebSearchRequest,
  WebSearchResponse,
} from '@thp/ports';
import { defaultClaudeModel, type AnthropicConfig } from './anthropic-llm-client.ts';

/**
 * Claude with Anthropic's web search tool, limited to the allowed sites and a number of
 * searches. The citations are the pages the tool returned that Claude cited, so a link is never
 * made up. Nothing is logged.
 */
export class AnthropicWebSearchClient implements WebSearchClient {
  private readonly client: Anthropic;
  private readonly model: string;

  constructor(config: AnthropicConfig) {
    this.client = new Anthropic({
      apiKey: config.apiKey,
      timeout: config.timeoutMs ?? 120_000,
      maxRetries: config.maxRetries ?? 2,
      ...(config.baseURL === undefined ? {} : { baseURL: config.baseURL }),
    });
    this.model = config.model ?? defaultClaudeModel;
  }

  /**
   * Searches; when Anthropic refuses because some allowed sites block its crawler, searches once
   * more without them, so one site's choice never breaks the search for everyone.
   */
  async search(request: WebSearchRequest): Promise<Result<WebSearchResponse, LlmError>> {
    const first = await this.ask(request);
    if (first.ok) return first;
    const blocked = blockedDomainsIn(first.error.detail);
    const allowedDomains = request.allowedDomains.filter((domain) => !blocked.includes(domain));
    const fewer = allowedDomains.length < request.allowedDomains.length;
    if (!fewer || allowedDomains.length === 0) return first;
    return this.ask({ ...request, allowedDomains });
  }

  private async ask(request: WebSearchRequest): Promise<Result<WebSearchResponse, LlmError>> {
    try {
      const response = await this.client.beta.messages.create({
        model: this.model,
        max_tokens: request.maxTokens,
        system: request.system,
        messages: [{ role: 'user', content: request.prompt }],
        tools: [
          {
            type: 'web_search_20260209',
            name: 'web_search',
            allowed_domains: [...request.allowedDomains],
            max_uses: request.maxSearches,
            // Plain results Claude can cite and we can read, not searches run from a sandbox.
            allowed_callers: ['direct'],
          },
        ],
      });
      if (response.stop_reason === 'refusal') return err({ code: 'refused' });
      const citations: WebCitation[] = [];
      const results: WebCitation[] = [];
      const text: string[] = [];
      for (const block of response.content) {
        if (block.type === 'web_search_tool_result' && Array.isArray(block.content)) {
          for (const page of block.content) results.push({ url: page.url, title: page.title });
        }
        if (block.type !== 'text') continue;
        text.push(block.text);
        for (const citation of block.citations ?? []) {
          if (citation.type === 'web_search_result_location') {
            citations.push({ url: citation.url, title: citation.title ?? '' });
          }
        }
      }
      const usage = response.usage;
      return ok({
        text: text.join(''),
        citations,
        results,
        searches: usage.server_tool_use?.web_search_requests ?? 0,
        stopReason: response.stop_reason === 'max_tokens' ? 'max_tokens' : 'end',
        usage: {
          inputTokens: usage.input_tokens,
          outputTokens: usage.output_tokens,
          cacheReadTokens: usage.cache_read_input_tokens ?? 0,
          cacheWriteTokens: usage.cache_creation_input_tokens ?? 0,
        },
      });
    } catch (error) {
      const detail = detailOf(error);
      const withDetail = detail === undefined ? {} : { detail };
      if (error instanceof Anthropic.RateLimitError) {
        return err({ code: 'rate_limited', ...withDetail });
      }
      const status: unknown = error instanceof Anthropic.APIError ? error.status : undefined;
      const retryable = typeof status !== 'number' || status >= 500 || [408, 409].includes(status);
      return err({ code: retryable ? 'unavailable' : 'invalid_request', ...withDetail });
    }
  }
}

/** The sites Anthropic named as blocking its crawler, from its error, e.g. ['britannica.com']. */
function blockedDomainsIn(detail: string | undefined): string[] {
  const list = /not accessible to our user agent: \[([^\]]*)\]/u.exec(detail ?? '')?.[1] ?? '';
  return list
    .split(',')
    .map((item) => item.trim().replace(/^['"]|['"]$/gu, ''))
    .filter((item) => item !== '');
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** The status and the service's own error type and message: never anything from the request. */
function detailOf(error: unknown): string | undefined {
  if (!(error instanceof Anthropic.APIError)) return undefined;
  const body: unknown = error.error;
  const inner = isRecord(body) && isRecord(body.error) ? body.error : {};
  const type = typeof inner.type === 'string' ? inner.type : 'error';
  const message = typeof inner.message === 'string' ? inner.message : error.message;
  const status = typeof error.status === 'number' ? `${String(error.status)} ` : '';
  return `${status}${type}: ${message}`.slice(0, 300);
}
