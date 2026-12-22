import { err, ok, type Result, type SupportPlanDraft } from '@thp/domain';
import type { DraftError, SupportPlanRequest, SupportPlanWriter } from '@thp/ports';

/** Drafts the same short plan for any group (or fails), recording what it was sent. */
export class FakeSupportPlanWriter implements SupportPlanWriter {
  readonly requests: SupportPlanRequest[] = [];

  constructor(private readonly failure: DraftError['code'] | null = null) {}

  write(request: SupportPlanRequest): Promise<Result<SupportPlanDraft, DraftError>> {
    this.requests.push(request);
    if (this.failure !== null) return Promise.resolve(err({ code: this.failure }));
    return Promise.resolve(
      ok({
        goal: `Master ${request.standard.code}`,
        strategy: 'Model it with concrete materials, then practise together.',
        activities: [
          { text: 'Warm-up with fraction strips', minutes: 10 },
          { text: 'Guided practice in pairs', minutes: 15 },
        ],
        materials: ['worksheet', 'game'],
        check: 'A 5-question quiz',
        reviewInDays: 10,
        supports:
          request.level === 'demonstrated'
            ? []
            : [
                { support: 'number_line', reason: 'Shows how far each number is from zero.' },
                { support: 'visuals', reason: 'Models make the size of each part easy to see.' },
              ],
      }),
    );
  }
}
