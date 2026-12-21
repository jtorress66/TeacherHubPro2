import { err, ok, type AdaptedText, type Result } from '@thp/domain';
import type { AdaptationRequest, AssignmentAdapter, DraftError } from '@thp/ports';

/** Adds "(adapted)" to every prompt and keeps the rest, or fails with a fixed error. */
export class FakeAssignmentAdapter implements AssignmentAdapter {
  readonly requests: AdaptationRequest[] = [];

  constructor(private readonly failure: DraftError['code'] | null = null) {}

  adapt(request: AdaptationRequest): Promise<Result<AdaptedText, DraftError>> {
    this.requests.push(request);
    if (this.failure !== null) return Promise.resolve(err({ code: this.failure }));
    return Promise.resolve(
      ok({
        instructions: request.text.instructions,
        questions: request.text.questions.map((question) => ({
          id: question.id,
          prompt: `${question.prompt} (adapted)`,
          instructions: question.instructions,
          options: question.options,
        })),
      }),
    );
  }
}
