import type {
  ChatSession,
  ChatSessionId,
  ChatTurn,
  ChatTurnId,
  Email,
  FollowUpKind,
  Lead,
  LeadId,
  LeadScore,
  LeadSource,
  LeadStatus,
  SentFollowUp,
} from '@thp/domain';

export interface LeadQuery {
  /** Part of a name, email or organization, any case. */
  readonly text?: string;
  readonly score?: LeadScore;
  readonly source?: LeadSource;
  readonly status?: LeadStatus;
  readonly limit: number;
}

/** Leads from the chatbot and contact form; read only by super admins (the use cases check). */
export interface LeadRepository {
  save(lead: Lead): Promise<void>;
  findById(id: LeadId): Promise<Lead | null>;
  /** Newest first. */
  search(query: LeadQuery): Promise<readonly Lead[]>;
  countByScore(): Promise<Readonly<Record<LeadScore, number>>>;
  /** Leads that came in at or after a time, oldest first, for the automatic emails. */
  listReceivedSince(since: Date): Promise<readonly Lead[]>;
}

/** Which automatic emails each lead got, and where each check-in's unsubscribe link points. */
export interface FollowUpLog {
  sentFor(leadId: LeadId): Promise<readonly SentFollowUp[]>;
  record(entry: {
    readonly leadId: LeadId;
    readonly kind: FollowUpKind;
    readonly sentAt: Date;
    /** The hash of the email's unsubscribe link token; null when it has no link. */
    readonly unsubscribeTokenHash: string | null;
  }): Promise<void>;
  /** The address an unsubscribe link went to, from the hash of its token. */
  emailForUnsubscribe(tokenHash: string): Promise<Email | null>;
}

/** Addresses that asked for no more check-in emails. */
export interface EmailOptOuts {
  has(email: Email): Promise<boolean>;
  add(email: Email, at: Date): Promise<void>;
}

/** The super admin's switch for the automatic emails; off until they turn it on. */
export interface FollowUpSwitch {
  isOn(): Promise<boolean>;
  set(on: boolean): Promise<void>;
}

export interface ChatSessionRepository {
  save(session: ChatSession): Promise<void>;
  findByTokenHash(tokenHash: string): Promise<ChatSession | null>;
  findById(id: ChatSessionId): Promise<ChatSession | null>;
  /** Messages sent by a visitor (hashed IP) since a time, across their sessions. */
  countVisitorMessagesSince(visitorHash: string, since: Date): Promise<number>;
  /** Deletes chats started before the cut-off, with their turns; returns how many. */
  deleteStartedBefore(cutoff: Date): Promise<number>;
}

/** Visitors' messages waiting for the chatbot's reply, answered one at a time by the worker. */
export interface ChatTurnQueue {
  enqueue(turn: ChatTurn): Promise<void>;
  /** Atomically takes the oldest pending turn (marks it taken so no other worker answers it). */
  claimNext(): Promise<ChatTurn | null>;
  answer(id: ChatTurnId, reply: string): Promise<void>;
  fail(id: ChatTurnId): Promise<void>;
  /** The session's turns, oldest first. */
  listForSession(sessionId: ChatSessionId): Promise<readonly ChatTurn[]>;
}
