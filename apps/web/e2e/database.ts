import { createHash, randomUUID } from 'node:crypto';
import { createDatabase } from '@thp/adapters';

const databaseUrl =
  process.env.DATABASE_URL ?? 'postgres://teacherhub:teacherhub@localhost:5433/teacherhub';

/**
 * Test-only: turns any super admin back into a teacher, so the first super admin setup page can
 * run again on every local E2E run against the shared test database.
 */
export async function resetSuperAdmins(): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    await db
      .updateTable('users')
      .set({ role: 'teacher' })
      .where('role', '=', 'super_admin')
      .execute();
  } finally {
    await db.destroy();
  }
}

/** Test-only: makes the account with this email its school's admin. */
export async function makeSchoolAdmin(email: string): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    await db
      .updateTable('users')
      .set({ role: 'school_admin' })
      .where('email', '=', email.toLowerCase())
      .execute();
  } finally {
    await db.destroy();
  }
}

/** Test-only: makes the account with this email a super admin, without the one-time setup page. */
export async function makeSuperAdmin(email: string): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    await db
      .updateTable('users')
      .set({ role: 'super_admin' })
      .where('email', '=', email.toLowerCase())
      .execute();
  } finally {
    await db.destroy();
  }
}

/** Test-only: moves the account with this email into the school of the account with the other. */
export async function joinSchoolOf(email: string, colleagueEmail: string): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    const colleague = await db
      .selectFrom('users')
      .select('school_id')
      .where('email', '=', colleagueEmail.toLowerCase())
      .executeTakeFirstOrThrow();
    await db
      .updateTable('users')
      .set({ school_id: colleague.school_id })
      .where('email', '=', email.toLowerCase())
      .execute();
  } finally {
    await db.destroy();
  }
}

/**
 * Test-only: ends the free trial of the school of the account with this email, as if its 7 days
 * passed long ago. Returns the school's id.
 */
export async function endTrialOf(email: string): Promise<string> {
  const db = createDatabase(databaseUrl);
  try {
    const { school_id: schoolId } = await db
      .selectFrom('users')
      .select('school_id')
      .where('email', '=', email.toLowerCase())
      .executeTakeFirstOrThrow();
    await db
      .updateTable('subscriptions')
      .set({ trial_ends_at: new Date(Date.now() - 24 * 60 * 60 * 1000) })
      .where('school_id', '=', schoolId)
      .execute();
    return schoolId;
  } finally {
    await db.destroy();
  }
}

/**
 * Test-only: forgets today's count of sample schools started, so local E2E runs against the
 * shared test database never reach the daily limit.
 */
export async function resetSampleSchoolLimit(): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    await db.deleteFrom('rate_limits').where('key', 'like', 'sample-school%').execute();
  } finally {
    await db.destroy();
  }
}

/** Test-only: removes every morning brief, so the page starts from "no brief yet" today. */
export async function clearBusinessBriefs(): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    await db.deleteFrom('business_briefs').execute();
  } finally {
    await db.destroy();
  }
}

/** Test-only: no search numbers collected yet, so the SEO page starts empty. */
export async function clearSeoReports(): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    await db.deleteFrom('seo_reports').execute();
  } finally {
    await db.destroy();
  }
}

/** Test-only: no site audit yet, so the SEO page's audit starts empty. */
export async function clearSiteAudits(): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    await db.deleteFrom('site_audits').execute();
  } finally {
    await db.destroy();
  }
}

/**
 * Test-only: the blog's content plan back to its default (off), and the assistant's drafts and
 * scheduled posts removed, so a test starts with an empty week.
 */
export async function resetBlogPlan(): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    await db.deleteFrom('blog_plan').execute();
    await db
      .deleteFrom('blog_posts')
      .where((eb) => eb.or([eb('origin', '=', 'assistant'), eb('scheduled_for', 'is not', null)]))
      .execute();
  } finally {
    await db.destroy();
  }
}

/** Test-only: a scheduled post's time has come, so the worker publishes it at its next round. */
export async function makeScheduledPostDue(postId: string): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    await db
      .updateTable('blog_posts')
      .set({ scheduled_for: new Date(Date.now() - 60_000) })
      .where('id', '=', postId)
      .execute();
  } finally {
    await db.destroy();
  }
}

/**
 * Test-only: records a check-in email to the sign-up lead of this address, as the worker would,
 * and returns the token of its unsubscribe link (only the token's hash is stored).
 */
export async function checkInUnsubscribeToken(email: string): Promise<string> {
  const db = createDatabase(databaseUrl);
  try {
    const lead = await db
      .selectFrom('leads')
      .select('id')
      .where('email', '=', email.toLowerCase())
      .where('source', '=', 'signup')
      .executeTakeFirstOrThrow();
    const token = `e2e-${randomUUID()}`;
    await db
      .insertInto('lead_follow_ups')
      .values({
        lead_id: lead.id,
        kind: 'trial_check_in',
        sent_at: new Date(),
        unsubscribe_token_hash: createHash('sha256').update(token).digest('hex'),
      })
      .execute();
    return token;
  } finally {
    await db.destroy();
  }
}

/** Test-only: whether this address asked for no more check-in emails. */
export async function isOptedOut(email: string): Promise<boolean> {
  const db = createDatabase(databaseUrl);
  try {
    const row = await db
      .selectFrom('email_opt_outs')
      .select('email')
      .where('email', '=', email.toLowerCase())
      .executeTakeFirst();
    return row !== undefined;
  } finally {
    await db.destroy();
  }
}

/** The platform owner's address in E2E runs (OWNER_EMAIL in playwright.config.ts). */
export const e2eOwnerEmail = 'owner@e2e-owner.test';

/**
 * Test-only: gives this account the owner's address (taking it from any earlier run's account)
 * and makes it a super admin, so it is the platform owner. Its session stays signed in.
 */
export async function becomeOwner(email: string): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    await db
      .updateTable('users')
      .set({ email: `former-owner-${randomUUID()}@e2e-owner.test` })
      .where('email', '=', e2eOwnerEmail)
      .execute();
    await db
      .updateTable('users')
      .set({ email: e2eOwnerEmail, role: 'super_admin' })
      .where('email', '=', email.toLowerCase())
      .execute();
  } finally {
    await db.destroy();
  }
}
