import type { LeadId } from '../shared/ids.ts';
import type { Language } from '../shared/language.ts';
import type { Lead } from './lead.ts';

// Sales follow-through: schools, districts and companies that asked about a quote are flagged
// when nobody answered in 3 days, and the assistant drafts an outreach letter for the founder to
// edit and send. Nothing is sent on its own.

/** What a school, district or company asks about. */
export const quoteInterests = ['school', 'enterprise'] as const;
/** Who speaks for a school or a district. */
export const quoteRoles = ['school_admin', 'principal', 'district'] as const;
/** Days a quote may wait before it is flagged. */
export const quoteWaitDays = 3;

/** A school, district or company that reached out from the website (not a teacher's own sign-up). */
export function isQuoteLead(lead: Pick<Lead, 'interest' | 'role' | 'source'>): boolean {
  if (lead.source === 'signup') return false;
  return (
    (quoteInterests as readonly string[]).includes(lead.interest) ||
    (quoteRoles as readonly string[]).includes(lead.role)
  );
}

/** A quote lead still "new" (nobody answered) after `quoteWaitDays`. */
export function quoteIsWaiting(
  lead: Pick<Lead, 'interest' | 'role' | 'source' | 'status' | 'createdAt'>,
  now: Date,
): boolean {
  const waitedMs = now.getTime() - lead.createdAt.getTime();
  return (
    isQuoteLead(lead) && lead.status === 'new' && waitedMs >= quoteWaitDays * 24 * 60 * 60 * 1000
  );
}

/** A letter may be drafted for an open lead from the website (sign-ups get the automatic emails). */
export const canDraftOutreach = (lead: Pick<Lead, 'source' | 'status'>): boolean =>
  lead.source !== 'signup' && lead.status !== 'closed';

export const outreachStatuses = ['drafting', 'drafted', 'failed', 'sent', 'dismissed'] as const;
export type OutreachStatus = (typeof outreachStatuses)[number];

/** A letter to one lead: drafted by the assistant, edited and sent by the founder. */
export interface OutreachLetter {
  readonly id: string;
  readonly leadId: LeadId;
  readonly status: OutreachStatus;
  readonly language: Language;
  /** Empty while drafting or when drafting failed. */
  readonly subject: string;
  readonly body: string;
  readonly createdAt: Date;
  /** When it was sent or dismissed. */
  readonly closedAt: Date | null;
}

export const outreachJobKind = 'marketing.outreach';
/** What drafting one letter may cost at most, in millionths of a dollar (about 1 cent). */
export const outreachEstimateMicros = 20_000;
/** A letter still drafting after this long was cut off (the worker restarted); it may be asked again. */
export const outreachDraftingTimeoutMs = 15 * 60 * 1000;
