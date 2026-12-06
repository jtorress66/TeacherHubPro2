import type {
  ChatFacts,
  InboxDraft,
  InboxMessage,
  InboxMessageId,
  InboxSender,
  Result,
} from '@thp/domain';
import type { DraftError } from '../ai/lesson-plan-drafter.ts';

/** The signature headers a mail provider sends with a webhook, as received. */
export interface InboundSignature {
  readonly id: string;
  readonly timestamp: string;
  readonly signature: string;
}

/**
 * Checks that a "new email arrived" notice really came from the mail provider. Gives the
 * received email's id, null for any other kind of notice, or `invalid` when the signature fails.
 */
export interface InboundMailVerifier {
  verify(
    payload: string,
    signature: InboundSignature,
  ): Result<{ readonly emailId: string } | null, 'invalid'>;
}

/** A received email, as the provider keeps it. */
export interface ReceivedMail {
  /** The From header, e.g. "Ana Ruiz <ana@school.edu>". */
  readonly from: string;
  readonly subject: string;
  /** Plain text; made from the HTML when the email has no text part. */
  readonly text: string;
  readonly messageId: string | null;
  readonly receivedAt: Date;
}

/** Reads a received email's content from the provider by its id. */
export interface ReceivedMailReader {
  read(emailId: string): Promise<Result<ReceivedMail, 'not_found' | 'unavailable'>>;
}

/** The founder's inbox; read and changed only by super admins (the use cases check). */
export interface InboxRepository {
  save(message: InboxMessage): Promise<void>;
  findById(id: InboxMessageId): Promise<InboxMessage | null>;
  findByProviderId(providerId: string): Promise<InboxMessage | null>;
  /** Flagged, waiting or drafted; oldest first. */
  listOpen(): Promise<readonly InboxMessage[]>;
  /** Replied to or dismissed, most recently closed first. */
  listClosed(limit: number): Promise<readonly InboxMessage[]>;
}

/** What the AI is told about one email: never the sender's address or anything else about them. */
export interface InboxReplyRequest {
  readonly facts: ChatFacts;
  readonly sender: InboxSender;
  readonly firstName: string;
  readonly subject: string;
  readonly body: string;
}

/** Drafts a reply to a lead's or customer's email, in their language, for the founder to edit. */
export interface InboxReplyWriter {
  draft(request: InboxReplyRequest): Promise<Result<InboxDraft, DraftError>>;
}
