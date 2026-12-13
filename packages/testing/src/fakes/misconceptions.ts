import { err, ok, type MisconceptionSummary, type Result } from '@thp/domain';
import type { DraftError, MisconceptionRequest, MisconceptionWriter } from '@thp/ports';

/** Flags the first slide for whoever answered it (or fails), and records each request. */
export class FakeMisconceptionWriter implements MisconceptionWriter {
  readonly requests: MisconceptionRequest[] = [];

  constructor(private readonly failure: DraftError['code'] | null = null) {}

  summarize(request: MisconceptionRequest): Promise<Result<MisconceptionSummary, DraftError>> {
    this.requests.push(request);
    if (this.failure !== null) return Promise.resolve(err({ code: this.failure }));
    const first = request.slides[0];
    const slide = String(first?.slide ?? 0);
    return Promise.resolve(
      ok({
        misunderstandings:
          first === undefined
            ? []
            : [
                {
                  slide: first.slide,
                  idea: `Some students mixed up “${first.prompt}”.`,
                  evidence: `Answers differed on slide ${slide}.`,
                  reteach: `Go over slide ${slide} again with a new example.`,
                  students: first.answers.map((a) => a.student),
                },
              ],
        strengths: ['Everyone took part.'],
      }),
    );
  }
}
