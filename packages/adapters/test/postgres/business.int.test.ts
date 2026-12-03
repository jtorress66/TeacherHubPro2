import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { aiSpendLedgerContract, businessBriefRepositoryContract } from '@thp/testing';
import {
  PostgresAiSpendLedger,
  PostgresBusinessBriefRepository,
  PostgresBusinessMetrics,
} from '../../src/postgres/repositories/postgres-business.ts';
import { connect, truncateAll } from './test-db.ts';

const db = connect();
afterAll(() => db.destroy());

businessBriefRepositoryContract('PostgresBusinessBriefRepository', async () => {
  await truncateAll(db);
  return new PostgresBusinessBriefRepository(db);
});

aiSpendLedgerContract('PostgresAiSpendLedger', async () => {
  await truncateAll(db);
  return new PostgresAiSpendLedger(db);
});

const now = new Date('2026-12-03T11:00:00Z');
const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 60 * 60 * 1000);
const daysAhead = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

const school = (id: string, createdAt: Date) =>
  db
    .insertInto('schools')
    .values({
      id,
      name: id,
      plan_format: 'simple',
      ai_enabled: true,
      student_flags_enabled: true,
      created_at: createdAt,
    })
    .execute();

const user = (id: string, schoolId: string, role: string, createdAt: Date) =>
  db
    .insertInto('users')
    .values({
      id,
      school_id: schoolId,
      email: `${id}@x.edu`,
      name: id,
      role,
      language: 'en',
      onboarding_status: 'completed',
      created_at: createdAt,
    })
    .execute();

describe('PostgresBusinessMetrics', () => {
  beforeEach(() => truncateAll(db));

  it('counts the last day and week, keeps sample schools apart, and hides contact details', async () => {
    await school('new-school', hoursAgo(2));
    await school('old-school', hoursAgo(24 * 30));
    await school('try-it', hoursAgo(3));
    await db
      .insertInto('sample_schools')
      .values({ school_id: 'try-it', started_at: hoursAgo(3), ends_at: daysAhead(1) })
      .execute();
    await user('new-teacher', 'new-school', 'teacher', hoursAgo(2));
    await user('week-teacher', 'old-school', 'teacher', hoursAgo(24 * 3));
    await user('old-teacher', 'old-school', 'teacher', hoursAgo(24 * 30));
    await user('sample-teacher', 'try-it', 'teacher', hoursAgo(3));
    await db
      .insertInto('subscriptions')
      .values([
        {
          id: 'sub-ending',
          school_id: 'new-school',
          owner_id: 'new-teacher',
          plan_id: 'individual_monthly',
          quantity: 1,
          status: 'trialing',
          trial_ends_at: daysAhead(3),
        },
        {
          id: 'sub-later',
          school_id: 'old-school',
          owner_id: 'week-teacher',
          plan_id: 'individual_monthly',
          quantity: 1,
          status: 'trialing',
          trial_ends_at: daysAhead(20),
        },
        {
          id: 'sub-paid',
          school_id: 'old-school',
          owner_id: 'old-teacher',
          plan_id: 'individual_monthly',
          quantity: 1,
          status: 'active',
          trial_ends_at: hoursAgo(24 * 20),
        },
      ])
      .execute();
    await db
      .insertInto('leads')
      .values({
        id: 'lead-1',
        name: 'Rosa Díaz',
        email: 'rosa@colegio.pr',
        organization: 'Colegio San Juan',
        role: 'principal',
        phone: '787-555-0199',
        interest: 'school',
        source: 'contact',
        message: 'Call me',
        locale: 'es',
        page: null,
        score: 'high',
        status: 'new',
        received_at: hoursAgo(1),
      })
      .execute();
    await db
      .insertInto('chat_sessions')
      .values({
        id: 'chat-1',
        token_hash: 'hash-1',
        visitor_hash: 'visitor-1',
        role: 'teacher',
        interest: 'pricing',
        locale: 'en',
        page: null,
        turns: 1,
        started_at: hoursAgo(5),
      })
      .execute();
    await db
      .insertInto('chat_turns')
      .values({
        id: 'turn-1',
        session_id: 'chat-1',
        message: 'Does it grade essays? Email me at kim@school.org',
        reply: null,
        status: 'answered',
        sent_at: hoursAgo(5),
      })
      .execute();

    const snapshot = await new PostgresBusinessMetrics(db).snapshot(now);

    expect(snapshot.lastDay).toEqual({
      signups: 1,
      newSchools: 1,
      sampleSchools: 1,
      leads: 1,
      applications: 0,
      chats: 1,
    });
    expect(snapshot.lastWeek.signups).toBe(2);
    expect(snapshot.totals).toEqual({ schools: 2, teachers: 3 });
    expect(snapshot.subscriptions).toEqual({
      trialing: 2,
      active: 1,
      past_due: 0,
      canceled: 0,
      expired: 0,
    });
    expect(snapshot.trialsEndingSoon).toBe(1);
    expect(snapshot.newLeads).toEqual([
      {
        organization: 'Colegio San Juan',
        role: 'principal',
        interest: 'school',
        score: 'high',
        source: 'contact',
      },
    ]);
    expect(snapshot.chatQuestions).toEqual(['Does it grade essays? Email me at [email]']);
    expect(JSON.stringify(snapshot)).not.toMatch(/rosa|Rosa|787|kim@/u);
    const metrics = new PostgresBusinessMetrics(db);
    expect(await metrics.visitorQuestions(hoursAgo(24 * 30), 10)).toEqual([
      'Does it grade essays? Email me at [email]',
    ]);
    expect(await metrics.visitorQuestions(hoursAgo(1), 10)).toEqual([]);
  });
});
