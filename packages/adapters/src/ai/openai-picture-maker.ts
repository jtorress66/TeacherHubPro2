import OpenAI from 'openai';
import { err, imageTypeOf, ok, type Result } from '@thp/domain';
import type { DrawnPicture, PictureMaker, PictureMakerError } from '@thp/ports';

export const defaultPictureModel = 'gpt-image-2.5-flare';

export interface OpenAiPictureConfig {
  readonly apiKey: string;
  readonly model?: string;
  readonly timeoutMs?: number;
  /** The SDK retries rate limits and server errors this many times. */
  readonly maxRetries?: number;
  readonly baseURL?: string;
}

/**
 * How every illustration looks, whatever the scene: safe for children, no words (image models
 * misspell them, and a lesson may be in any language), nobody real, and never a fake photo.
 */
export const picturePrompt = (scene: string): string =>
  `A friendly, modern flat illustration for a school lesson, with soft colors and clear shapes on a light background.
Scene: ${scene}
Rules: no text, letters, numbers, labels, logos or watermarks anywhere. Nobody real or recognizable, and no flags or brands. Do not make it look like a photograph. Safe and kind for young children: nothing scary, violent or sad. People, if any, are varied and drawn simply.`;

/** 4xx other than timeouts, conflicts and rate limits cannot succeed on retry. */
function errorCode(error: unknown): PictureMakerError['code'] {
  if (error instanceof OpenAI.RateLimitError) return 'rate_limited';
  if (!(error instanceof OpenAI.APIError)) return 'unavailable';
  if (error.code === 'moderation_blocked') return 'refused';
  const status: unknown = error.status;
  const retryable = typeof status !== 'number' || status >= 500 || [408, 409].includes(status);
  return retryable ? 'unavailable' : 'invalid_request';
}

/** Illustrations through OpenAI's official SDK, as small JPEG files. Nothing is logged. */
export class OpenAiPictureMaker implements PictureMaker {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(config: OpenAiPictureConfig) {
    this.client = new OpenAI({
      apiKey: config.apiKey,
      timeout: config.timeoutMs ?? 120_000,
      maxRetries: config.maxRetries ?? 1,
      ...(config.baseURL === undefined ? {} : { baseURL: config.baseURL }),
    });
    this.model = config.model ?? defaultPictureModel;
  }

  async draw(request: {
    readonly scene: string;
  }): Promise<Result<DrawnPicture, PictureMakerError>> {
    try {
      const response = await this.client.images.generate({
        model: this.model,
        prompt: picturePrompt(request.scene),
        n: 1,
        size: '1536x1024',
        quality: 'medium',
        output_format: 'jpeg',
        output_compression: 80,
        moderation: 'auto',
      });
      const encoded = response.data?.[0]?.b64_json;
      const bytes = encoded === undefined ? null : new Uint8Array(Buffer.from(encoded, 'base64'));
      const contentType = bytes === null ? null : imageTypeOf(bytes);
      return bytes === null || contentType === null
        ? err({ code: 'unavailable' })
        : ok({ bytes, contentType });
    } catch (error) {
      return err({ code: errorCode(error) });
    }
  }
}
