import { err, ok, type AdaptedGameText, type Result } from '@thp/domain';
import type { DraftError, GameAdaptationRequest, GameAdapter } from '@thp/ports';

/** Adds "(adapted)" to every item's text and keeps its choices, or fails with a fixed error. */
export class FakeGameAdapter implements GameAdapter {
  readonly requests: GameAdaptationRequest[] = [];

  constructor(private readonly failure: DraftError['code'] | null = null) {}

  adapt(request: GameAdaptationRequest): Promise<Result<AdaptedGameText, DraftError>> {
    this.requests.push(request);
    if (this.failure !== null) return Promise.resolve(err({ code: this.failure }));
    return Promise.resolve(
      ok({
        items: request.text.items.map((item) => ({
          index: item.index,
          text: `${item.text} (adapted)`,
          options: item.options,
        })),
      }),
    );
  }
}
