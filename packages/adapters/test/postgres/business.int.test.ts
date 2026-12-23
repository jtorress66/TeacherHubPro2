import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import {
  aBlogPost,
  aBlogTranslation,
  aiSpendLedgerContract,
  businessBriefRepositoryContract,
  businessHealthRepositoryContract,
} from '@thp/testing';
import type { BlogPostId } from '@thp/domain';
import { PostgresBlogPostRepository } from '../../src/postgres/repositories/postgres-blog.ts';
import {
  PostgresAiSpendLedger,
  PostgresBusinessBriefRepository,
  PostgresBusinessMetrics,
} from '../../src/postgres/repositories/postgres-business.ts';
import {
  PostgresBusinessHealthRepository,
  PostgresGrowthMetrics,
} from '../../src/postgres/repositories/postgres-health.ts';
import { connect, truncateAll } from './test-db.ts';

const db = connect();
afterAll(() => db.destroy());

businessBriefRepositoryContract('PostgresBusinessBriefRepository', async () => {
  await truncateAll(db);
  return new PostgresBusinessBriefRepository(db);
});

businessHealthRepositoryContract('PostgresBusinessHealthRepository', async () => {
  await truncateAll(db);
  return new PostgresBusinessHealthRepository(db);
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
      name_key: id,
      plan_format: 'simple',
      standards_list: 'common_core',
      ai_enabled: true,
      student_flags_enabled: true,
      student_links_need_consent: false,
      ai_use_rule: 'off',
      preview_enabled: false,
      spoken_answers_enabled: false,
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
          trial_ai_used: 0,
        },
        {
          id: 'sub-later',
          school_id: 'old-school',
          owner_id: 'week-teacher',
          plan_id: 'individual_monthly',
          quantity: 1,
          status: 'trialing',
          trial_ends_at: daysAhead(20),
          trial_ai_used: 0,
        },
        {
          id: 'sub-paid',
          school_id: 'old-school',
          owner_id: 'old-teacher',
          plan_id: 'individual_monthly',
          quantity: 1,
          status: 'active',
          trial_ends_at: hoursAgo(24 * 20),
          trial_ai_used: 0,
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
    // Two older leads: a district nobody answered for 4 days (waiting), and one already contacted.
    for (const [id, status] of [
      ['lead-old', 'new'],
      ['lead-done', 'contacted'],
    ] as const) {
      await db
        .insertInto('leads')
        .values({
          id,
          name: 'Luis Ortiz',
          email: `${id}@distrito.pr`,
          organization: 'Distrito Norte',
          role: 'district',
          phone: null,
          interest: 'pricing',
          source: 'contact',
          message: null,
          locale: 'es',
          page: null,
          score: 'high',
          status,
          received_at: hoursAgo(96),
        })
        .execute();
    }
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
    expect(snapshot.quotesWaiting).toBe(1);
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

  it('counts the assistant’s drafts waiting for review and finds the next scheduled post', async () => {
    const posts = new PostgresBlogPostRepository(db);
    const post = (id: string, over: Parameters<typeof aBlogPost>[0]) =>
      posts.save(
        aBlogPost({
          id: id as BlogPostId,
          translations: [aBlogTranslation({ slug: id })],
          ...over,
        }),
      );
    await post('waiting-1', { origin: 'assistant' });
    await post('waiting-2', { origin: 'assistant' });
    await post('mine', { origin: 'editor' });
    await post('soon', { origin: 'assistant', scheduledFor: daysAhead(2) });
    await post('later', { origin: 'editor', scheduledFor: daysAhead(5) });
    await post('live', {
      origin: 'assistant',
      translations: [
        aBlogTranslation({ slug: 'live', status: 'published', publishedAt: hoursAgo(1) }),
      ],
    });
    const snapshot = await new PostgresBusinessMetrics(db).snapshot(now);
    // Two days after 2026-12-03 11:00 UTC is 2026-12-05 07:00 in Puerto Rico.
    expect(snapshot.blog).toEqual({ draftsWaiting: 2, nextPostAt: '2026-12-05 07:00' });
  });

  it('has no drafts and no next post on an empty blog', async () => {
    expect((await new PostgresBusinessMetrics(db).snapshot(now)).blog).toEqual({
      draftsWaiting: 0,
      nextPostAt: null,
    });
  });
});

describe('PostgresGrowthMetrics', () => {
  beforeEach(() => truncateAll(db));

  const lead = (id: string, email: string, channel: string | null, at: Date, source = 'signup') =>
    db
      .insertInto('leads')
      .values({
        id,
        name: id,
        email,
        organization: null,
        role: 'teacher',
        phone: null,
        interest: 'trial',
        source,
        message: null,
        locale: 'en',
        page: null,
        score: 'medium',
        status: 'new',
        received_at: at,
        arrival_channel: channel,
        arrival_site: null,
        arrival_campaign: null,
        arrival_landing: channel === null ? null : '/en',
      })
      .execute();

  it('counts sign-ups and paying customers by how they found the website', async () => {
    await school('s1', hoursAgo(100));
    await user('paying', 's1', 'teacher', hoursAgo(100));
    await user('trying', 's1', 'teacher', hoursAgo(100));
    await db
      .insertInto('subscriptions')
      .values([
        {
          id: 'sub-paying',
          school_id: 's1',
          owner_id: 'paying',
          plan_id: 'school',
          quantity: 12,
          status: 'active',
          trial_ends_at: hoursAgo(50),
          trial_ai_used: 0,
        },
        {
          id: 'sub-trying',
          school_id: 's1',
          owner_id: 'trying',
          plan_id: 'individual_monthly',
          quantity: 1,
          status: 'trialing',
          trial_ends_at: daysAhead(5),
          trial_ai_used: 0,
        },
      ])
      .execute();
    await lead('l1', 'PAYING@x.edu', 'linkedin', hoursAgo(5));
    await lead('l2', 'trying@x.edu', 'linkedin', hoursAgo(4));
    await lead('l3', 'other@x.edu', null, hoursAgo(3));
    await lead('l4', 'old@x.edu', 'google', hoursAgo(24 * 40));
    await lead('l5', 'chat@x.edu', 'google', hoursAgo(2), 'chat');

    const growth = new PostgresGrowthMetrics(db);
    expect(await growth.signupsByChannel(hoursAgo(24), now)).toEqual([
      { channel: 'linkedin', count: 2 },
      { channel: null, count: 1 },
    ]);
    expect(await growth.customersByChannel()).toEqual([{ channel: 'linkedin', count: 1 }]);
    expect(await growth.activeSubscriptions()).toEqual([{ planId: 'school', quantity: 12 }]);
  });
});
