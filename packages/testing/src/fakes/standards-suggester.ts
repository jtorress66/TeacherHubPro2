import { err, ok, type QuestionSuggestion, type Result } from '@thp/domain';
import type { DraftError, StandardsRequest, StandardsSuggester } from '@thp/ports';

/** Suggests the assignment's first standard for every question (or fails), recording requests. */
export class FakeStandardsSuggester implements StandardsSuggester {
  readonly requests: StandardsRequest[] = [];

  constructor(private readonly failure: DraftError['code'] | null = null) {}

  suggest(request: StandardsRequest): Promise<Result<readonly QuestionSuggestion[], DraftError>> {
    this.requests.push(request);
    if (this.failure !== null) return Promise.resolve(err({ code: this.failure }));
    const first = request.standards[0]?.code;
    return Promise.resolve(
      ok(
        request.questions.map((question) => ({
          questionId: question.id,
          codes: first === undefined ? [] : [first],
        })),
      ),
    );
  }
}
