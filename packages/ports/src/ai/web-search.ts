import type { Result } from '@thp/domain';
import type { LlmError, LlmUsage } from './llm-client.ts';

export interface WebSearchRequest {
  readonly system: string;
  readonly prompt: string;
  /** The only sites the model may search. */
  readonly allowedDomains: readonly string[];
  /** The most searches the model may run for this request. */
  readonly maxSearches: number;
  readonly maxTokens: number;
}

/** A web page the model cited, as the search tool returned it (never a link the model typed). */
export interface WebCitation {
  readonly url: string;
  readonly title: string;
}

export interface WebSearchResponse {
  readonly text: string;
  readonly citations: readonly WebCitation[];
  /** Every page the search tool returned, cited or not. */
  readonly results: readonly WebCitation[];
  /** Searches run, which are billed apart from tokens. */
  readonly searches: number;
  readonly stopReason: 'end' | 'max_tokens';
  readonly usage?: LlmUsage;
}

/** A model that may search the web (on the allowed sites only) before it answers. */
export interface WebSearchClient {
  search(request: WebSearchRequest): Promise<Result<WebSearchResponse, LlmError>>;
}
