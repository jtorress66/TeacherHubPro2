import { ok, type LeadId, type OutreachLetter, type Result } from '@thp/domain';
import type {
  DraftError,
  OutreachDraft,
  OutreachLetterRepository,
  OutreachRequest,
  OutreachWriter,
} from '@thp/ports';

export class InMemoryOutreachLetterRepository implements OutreachLetterRepository {
  private readonly letters = new Map<string, OutreachLetter>();

  save(letter: OutreachLetter) {
    this.letters.set(letter.id, letter);
    return Promise.resolve();
  }

  findById(id: string) {
    return Promise.resolve(this.letters.get(id) ?? null);
  }

  latestForLeads(leadIds: readonly LeadId[]) {
    const latest = new Map<LeadId, OutreachLetter>();
    for (const letter of this.letters.values()) {
      if (!leadIds.includes(letter.leadId)) continue;
      const current = latest.get(letter.leadId);
      if (current === undefined || letter.createdAt > current.createdAt) {
        latest.set(letter.leadId, letter);
      }
    }
    return Promise.resolve([...latest.values()]);
  }
}

export const anOutreachLetter = (overrides: Partial<OutreachLetter> = {}): OutreachLetter => ({
  id: 'letter-1',
  leadId: 'lead-1' as LeadId,
  status: 'drafted',
  language: 'es',
  subject: 'TeacherHubPro para el Colegio San José',
  body: 'Hola, Ana:\n\nGracias por escribirnos. El plan School cuesta $6 por maestro al mes.',
  createdAt: new Date('2026-12-10T12:00:00Z'),
  closedAt: null,
  ...overrides,
});

/** Answers with a fixed letter, or fails; keeps what it was asked. */
export class FakeOutreachWriter implements OutreachWriter {
  readonly requests: OutreachRequest[] = [];

  constructor(
    private readonly outcome: Result<OutreachDraft, DraftError> = ok({
      subject: 'TeacherHubPro para su escuela',
      body: 'Hola, Ana:\n\nGracias por escribirnos. El plan School cuesta $6 por maestro al mes.',
    }),
  ) {}

  draft(request: OutreachRequest): Promise<Result<OutreachDraft, DraftError>> {
    this.requests.push(request);
    return Promise.resolve(this.outcome);
  }
}
