import { describe, expect, it } from 'vitest';
import type { Email } from '../shared/email.ts';
import type { LeadId } from '../shared/ids.ts';
import type { Lead } from './lead.ts';
import { canDraftOutreach, isQuoteLead, quoteIsWaiting } from './outreach.ts';

const now = new Date('2026-12-10T12:00:00Z');
const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

const lead = (overrides: Partial<Lead> = {}): Lead => ({
  id: 'lead-1' as LeadId,
  name: 'Ana Ruiz',
  email: 'ana@school.edu' as Email,
  organization: 'Colegio San José',
  role: 'principal',
  phone: null,
  interest: 'school',
  source: 'contact',
  message: null,
  locale: 'es',
  page: null,
  score: 'high',
  status: 'new',
  createdAt: daysAgo(4),
  arrival: null,
  ...overrides,
});

describe('isQuoteLead', () => {
  it('is a school, district or enterprise asking from the website', () => {
    expect(isQuoteLead(lead())).toBe(true);
    expect(isQuoteLead(lead({ role: 'teacher', interest: 'enterprise' }))).toBe(true);
    expect(isQuoteLead(lead({ role: 'district', interest: 'pricing' }))).toBe(true);
    expect(isQuoteLead(lead({ role: 'teacher', interest: 'features' }))).toBe(false);
    // A teacher's own sign-up is not a quote.
    expect(isQuoteLead(lead({ source: 'signup' }))).toBe(false);
  });
});

describe('quoteIsWaiting', () => {
  it('is a quote lead nobody has answered for 3 days', () => {
    expect(quoteIsWaiting(lead(), now)).toBe(true);
    expect(quoteIsWaiting(lead({ createdAt: daysAgo(2) }), now)).toBe(false);
    expect(quoteIsWaiting(lead({ status: 'contacted' }), now)).toBe(false);
    expect(quoteIsWaiting(lead({ status: 'closed' }), now)).toBe(false);
    expect(quoteIsWaiting(lead({ role: 'teacher', interest: 'demo' }), now)).toBe(false);
  });
});

describe('canDraftOutreach', () => {
  it('drafts a letter for any open lead that is not a teacher’s own sign-up', () => {
    expect(canDraftOutreach(lead())).toBe(true);
    expect(canDraftOutreach(lead({ role: 'teacher', interest: 'demo' }))).toBe(true);
    expect(canDraftOutreach(lead({ status: 'closed' }))).toBe(false);
    expect(canDraftOutreach(lead({ source: 'signup' }))).toBe(false);
  });
});
