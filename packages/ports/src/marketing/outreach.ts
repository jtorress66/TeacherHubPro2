import type { ChatFacts, Language, LeadId, OutreachLetter, Result } from '@thp/domain';
import type { DraftError } from '../ai/lesson-plan-drafter.ts';

/** Outreach letters to leads; read and changed only by super admins (the use cases check). */
export interface OutreachLetterRepository {
  save(letter: OutreachLetter): Promise<void>;
  findById(id: string): Promise<OutreachLetter | null>;
  /** The newest letter of each of these leads that has one. */
  latestForLeads(leadIds: readonly LeadId[]): Promise<readonly OutreachLetter[]>;
}

/** What the AI is told about a lead: never their email, phone or message, only these. */
export interface OutreachRequest {
  readonly facts: ChatFacts;
  readonly language: Language;
  readonly firstName: string;
  /** The school, district or company, when they gave one. */
  readonly organization: string | null;
  readonly role: string;
  /** What they asked about on the website (pricing, school, demo…). */
  readonly interest: string;
}

export interface OutreachDraft {
  readonly subject: string;
  readonly body: string;
}

/** Drafts the founder's outreach letter to one lead, in their language, for the founder to edit. */
export interface OutreachWriter {
  draft(request: OutreachRequest): Promise<Result<OutreachDraft, DraftError>>;
}
