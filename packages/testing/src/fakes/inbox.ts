import { err, ok, type Email, type InboxDraft, type InboxMessage, type Result } from '@thp/domain';
import type {
  DraftError,
  InboundMailVerifier,
  InboundSignature,
  InboxReplyRequest,
  InboxReplyWriter,
  InboxRepository,
  ReceivedMail,
  ReceivedMailReader,
} from '@thp/ports';

export class InMemoryInboxRepository implements InboxRepository {
  private readonly messages = new Map<string, InboxMessage>();

  save(message: InboxMessage) {
    this.messages.set(message.id, message);
    return Promise.resolve();
  }

  findById(id: InboxMessage['id']) {
    return Promise.resolve(this.messages.get(id) ?? null);
  }

  findByProviderId(providerId: string) {
    return Promise.resolve(
      [...this.messages.values()].find((m) => m.providerId === providerId) ?? null,
    );
  }

  listOpen() {
    return Promise.resolve(
      [...this.messages.values()]
        .filter((m) => m.status === 'flagged' || m.status === 'waiting' || m.status === 'drafted')
        .sort(
          (a, b) => a.receivedAt.getTime() - b.receivedAt.getTime() || a.id.localeCompare(b.id),
        ),
    );
  }

  listClosed(limit: number) {
    return Promise.resolve(
      [...this.messages.values()]
        .filter((m) => m.closedAt !== null)
        .sort((a, b) => (b.closedAt?.getTime() ?? 0) - (a.closedAt?.getTime() ?? 0))
        .slice(0, limit),
    );
  }
}

export const anInboxMessage = (overrides: Partial<InboxMessage> = {}): InboxMessage => ({
  id: 'inbox-1' as InboxMessage['id'],
  providerId: 'provider-1',
  fromEmail: 'ana@school.edu' as Email,
  fromName: 'Ana Ruiz',
  sender: 'lead',
  subject: 'Pricing for our school',
  body: 'How much is the school plan for 12 teachers?',
  messageId: '<abc@mail.school.edu>',
  receivedAt: new Date('2026-12-06T12:00:00Z'),
  status: 'drafted',
  draft: {
    language: 'en',
    subject: 'Re: Pricing for our school',
    body: 'Hi Ana,\n\nThe School plan is $6 per teacher per month.',
  },
  reply: null,
  closedAt: null,
  ...overrides,
});

/** Accepts a notice whose signature is "valid"; the payload is the email id ("" for another kind). */
export class FakeInboundMailVerifier implements InboundMailVerifier {
  verify(
    payload: string,
    signature: InboundSignature,
  ): Result<{ readonly emailId: string } | null, 'invalid'> {
    if (signature.signature !== 'valid') return err('invalid');
    return ok(payload === '' ? null : { emailId: payload });
  }
}

/** Received emails by id; an unknown id is not found, and `down` makes every read unavailable. */
export class FakeReceivedMailReader implements ReceivedMailReader {
  readonly reads: string[] = [];
  down = false;

  constructor(private readonly mails: Readonly<Record<string, ReceivedMail>> = {}) {}

  read(emailId: string): Promise<Result<ReceivedMail, 'not_found' | 'unavailable'>> {
    this.reads.push(emailId);
    if (this.down) return Promise.resolve(err('unavailable'));
    const mail = this.mails[emailId];
    return Promise.resolve(mail === undefined ? err('not_found') : ok(mail));
  }
}

export const aReceivedMail = (overrides: Partial<ReceivedMail> = {}): ReceivedMail => ({
  from: 'Ana Ruiz <Ana@School.edu>',
  subject: 'Pricing for our school',
  text: 'How much is the school plan for 12 teachers?\n\nOn Mon, Dec 1, 2026 Juan wrote:\n> Welcome',
  messageId: '<abc@mail.school.edu>',
  receivedAt: new Date('2026-12-06T12:00:00Z'),
  ...overrides,
});

/** Answers with a fixed draft, or fails; keeps what it was asked. */
export class FakeInboxReplyWriter implements InboxReplyWriter {
  readonly requests: InboxReplyRequest[] = [];

  constructor(
    private readonly outcome: Result<InboxDraft, DraftError> = ok({
      language: 'en',
      subject: 'Re: Pricing for our school',
      body: 'Hi Ana,\n\nThe School plan is $6 per teacher per month.',
    }),
  ) {}

  draft(request: InboxReplyRequest): Promise<Result<InboxDraft, DraftError>> {
    this.requests.push(request);
    return Promise.resolve(this.outcome);
  }
}
