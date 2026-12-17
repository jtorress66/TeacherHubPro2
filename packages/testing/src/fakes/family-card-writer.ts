import { err, ok, type FamilyCardContent, type Result } from '@thp/domain';
import type { DraftError, FamilyCardRequest, FamilyCardWriter } from '@thp/ports';

/** Drafts the same short card for any standard (or fails), recording what it was sent. */
export class FakeFamilyCardWriter implements FamilyCardWriter {
  readonly requests: FamilyCardRequest[] = [];

  constructor(private readonly failure: DraftError['code'] | null = null) {}

  write(request: FamilyCardRequest): Promise<Result<FamilyCardContent, DraftError>> {
    this.requests.push(request);
    if (this.failure !== null) return Promise.resolve(err({ code: this.failure }));
    return Promise.resolve(
      ok({
        title: `About ${request.standard.code}`,
        meaning: 'Your child is learning to compare fractions.',
        steps: ['Cut a sandwich into 4 and another into 8.', 'Ask which piece is bigger.'],
        minutes: 10,
      }),
    );
  }
}
