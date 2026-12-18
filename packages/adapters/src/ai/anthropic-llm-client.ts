import Anthropic from '@anthropic-ai/sdk';
import { err, ok, type Result } from '@thp/domain';
import type {
  BetaMessageParam,
  BetaTextBlockParam,
  BetaUsage,
} from '@anthropic-ai/sdk/resources/beta/messages/messages';
import type {
  LlmClient,
  LlmError,
  LlmMessage,
  LlmRequest,
  LlmResponse,
  LlmUsage,
} from '@thp/ports';

export const defaultClaudeModel = 'claude-sonnet-5-5';

export interface AnthropicConfig {
  readonly apiKey: string;
  readonly model?: string;
  /** How hard the model thinks; left to the model's default when unset. */
  readonly effort?: 'low' | 'medium' | 'high';
  /**
   * Whether a refusal is offered to Claude's server-side fallback model (on by default). Haiku
   * has none, so its client turns this off.
   */
  readonly serverFallback?: boolean;
  /** How long to wait for the reply to start; once it streams, it is never cut off. */
  readonly timeoutMs?: number;
  /** The SDK retries rate limits, overloads and server errors this many times. */
  readonly maxRetries?: number;
  readonly baseURL?: string;
  /** Told when Claude refuses the key itself (expired, deleted or wrong), never with the key. */
  readonly onKeyRefused?: () => void;
}

/** What a free check of the key found. */
export type KeyCheck = 'ok' | 'refused' | 'unreachable';

const isKeyRefusal = (error: unknown): boolean =>
  error instanceof Anthropic.AuthenticationError ||
  error instanceof Anthropic.PermissionDeniedError;

/**
 * Prompt caching: a breakpoint caches everything before it, so it goes on text that is the same
 * on every request for a task. The 5-minute cache is refreshed by each read; Claude ignores
 * breakpoints on prefixes too short to cache (512 tokens on Sonnet 5.5), at no charge.
 */
const cached = { type: 'ephemeral' } as const;

/** The system prompt is fixed per agent, so it is always a cache breakpoint. */
const systemBlocks = (system: string): BetaTextBlockParam[] => [
  { type: 'text', text: system, cache_control: cached },
];

/** A message's stable prefix becomes its own cached block, with the rest after it. */
function messageParam({ role, content, stablePrefix }: LlmMessage): BetaMessageParam {
  if (stablePrefix === undefined || stablePrefix === '' || !content.startsWith(stablePrefix)) {
    return { role, content };
  }
  const rest = content.slice(stablePrefix.length);
  return {
    role,
    content: [
      { type: 'text', text: stablePrefix, cache_control: cached },
      ...(rest === '' ? [] : [{ type: 'text' as const, text: rest }]),
    ],
  };
}

const usageOf = (usage: BetaUsage): LlmUsage => ({
  inputTokens: usage.input_tokens,
  outputTokens: usage.output_tokens,
  cacheReadTokens: usage.cache_read_input_tokens ?? 0,
  cacheWriteTokens: usage.cache_creation_input_tokens ?? 0,
});

/** 4xx other than timeouts, conflicts and rate limits cannot succeed on retry. */
function errorCode(error: unknown): LlmError['code'] {
  if (error instanceof Anthropic.RateLimitError) return 'rate_limited';
  const status: unknown = error instanceof Anthropic.APIError ? error.status : undefined;
  const retryable = typeof status !== 'number' || status >= 500 || [408, 409].includes(status);
  return retryable ? 'unavailable' : 'invalid_request';
}

/**
 * Claude through the official SDK. A refusal is offered to Claude's server-side fallback model
 * first, and reported as `refused` only if the whole chain declines. Nothing is logged.
 *
 * Replies are streamed: the SDK's timeout covers only the wait for the reply to start, so a long
 * draft is never cut off and sent again (each resend is paid for). Rate limits and server errors
 * before the reply starts are still retried.
 */
export class AnthropicLlmClient implements LlmClient {
  private readonly client: Anthropic;
  private readonly model: string;
  private readonly effort: AnthropicConfig['effort'];
  private readonly serverFallback: boolean;
  private readonly onKeyRefused: () => void;

  constructor(config: AnthropicConfig) {
    this.onKeyRefused = config.onKeyRefused ?? (() => undefined);
    this.client = new Anthropic({
      apiKey: config.apiKey,
      timeout: config.timeoutMs ?? 120_000,
      maxRetries: config.maxRetries ?? 2,
      ...(config.baseURL === undefined ? {} : { baseURL: config.baseURL }),
    });
    this.model = config.model ?? defaultClaudeModel;
    this.effort = config.effort;
    this.serverFallback = config.serverFallback ?? true;
  }

  async complete(request: LlmRequest): Promise<Result<LlmResponse, LlmError>> {
    try {
      const response = await this.client.beta.messages
        .stream({
          model: this.model,
          max_tokens: request.maxTokens,
          system: systemBlocks(request.system),
          messages: request.messages.map(messageParam),
          ...(this.effort === undefined ? {} : { output_config: { effort: this.effort } }),
          ...(this.serverFallback
            ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
            : {}),
        })
        .finalMessage();
      if (response.stop_reason === 'refusal') return err({ code: 'refused' });
      const text = response.content.flatMap((block) => (block.type === 'text' ? [block.text] : []));
      return ok({
        text: text.join(''),
        stopReason: response.stop_reason === 'max_tokens' ? 'max_tokens' : 'end',
        usage: usageOf(response.usage),
      });
    } catch (error) {
      if (isKeyRefusal(error)) this.onKeyRefused();
      return err({ code: errorCode(error) });
    }
  }

  /** Whether Claude accepts the key, by listing models: free, and writes nothing. */
  async checkKey(): Promise<KeyCheck> {
    try {
      await this.client.models.list({ limit: 1 });
      return 'ok';
    } catch (error) {
      return isKeyRefusal(error) ? 'refused' : 'unreachable';
    }
  }
}
