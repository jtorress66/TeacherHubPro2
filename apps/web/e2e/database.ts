import { createHash, randomUUID } from 'node:crypto';
import { createDatabase } from '@thp/adapters';
import type { LessonPart } from '@thp/domain';

const databaseUrl =
  process.env.DATABASE_URL ?? 'postgres://teacherhub:teacherhub@localhost:5433/teacherhub';

/**
 * Test-only: runs `step` with no super admin, so the first super admin setup page can run, then
 * gives the role back to everyone who had it. Other tests running at the same time need their
 * super admins, so keep `step` as short as the setup itself.
 */
export async function withoutSuperAdmins(step: () => Promise<void>): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    const demoted = await db
      .updateTable('users')
      .set({ role: 'teacher' })
      .where('role', '=', 'super_admin')
      .returning('id')
      .execute();
    try {
      await step();
    } finally {
      if (demoted.length > 0) {
        await db
          .updateTable('users')
          .set({ role: 'super_admin' })
          .where(
            'id',
            'in',
            demoted.map((row) => row.id),
          )
          .execute();
      }
    }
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

/** Test-only: makes the account with this email its school's principal (view only). */
export async function makePrincipal(email: string): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    await db
      .updateTable('users')
      .set({ role: 'principal' })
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
/** Test-only: marks this many of the school's free-trial AI uses as spent. */
export async function setTrialAiUsed(email: string, used: number): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    const { school_id: schoolId } = await db
      .selectFrom('users')
      .select('school_id')
      .where('email', '=', email.toLowerCase())
      .executeTakeFirstOrThrow();
    await db
      .updateTable('subscriptions')
      .set({ trial_ai_used: used })
      .where('school_id', '=', schoolId)
      .execute();
  } finally {
    await db.destroy();
  }
}

/** Test-only: the TeacherHubPro 2.0 preview on or off for the school of this account. */
export async function setPreviewOf(email: string, on: boolean): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    const { school_id: schoolId } = await db
      .selectFrom('users')
      .select('school_id')
      .where('email', '=', email.toLowerCase())
      .executeTakeFirstOrThrow();
    await db
      .updateTable('schools')
      .set({ preview_enabled: on })
      .where('id', '=', schoolId)
      .execute();
  } finally {
    await db.destroy();
  }
}

/** Test-only: the school's paid plan is canceled, as when Stripe ends it. */
export async function cancelPlanOf(email: string): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    const { school_id: schoolId } = await db
      .selectFrom('users')
      .select('school_id')
      .where('email', '=', email.toLowerCase())
      .executeTakeFirstOrThrow();
    await db
      .updateTable('subscriptions')
      .set({ status: 'canceled' })
      .where('school_id', '=', schoolId)
      .execute();
  } finally {
    await db.destroy();
  }
}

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

/**
 * Test-only: a published blog post in one language with a title too short for search results,
 * flagged as such in today's site audit (kept with any other problems it found). Returns its
 * address on the site, e.g. /en/blog/plan-1a2b3c4d.
 */
export async function flaggedBlogPost(locale: string, stamp: string): Promise<string> {
  const db = createDatabase(databaseUrl);
  try {
    const id = `e2e-post-${stamp}`;
    const slug = `plan-${stamp}`;
    const now = new Date();
    await db
      .insertInto('blog_posts')
      .values({ id, category: 'lesson-planning', cover_key: null, author: 'E2E', created_at: now })
      .execute();
    await db
      .insertInto('blog_translations')
      .values({
        post_id: id,
        locale,
        slug,
        title: `Plan ${stamp}`,
        description:
          locale === 'es'
            ? 'Cómo planificar una semana de clases alrededor de una meta clara, día por día.'
            : 'How to plan a week of lessons around one clear goal, one day at a time.',
        body:
          locale === 'es'
            ? 'Elija una meta para la semana y planifique cada día de clases con la lista de los pasos para el salón.'
            : 'Pick one goal for the week and plan each day of lessons around it, with the checklist for the class.',
        cover_alt: '',
        status: 'published',
        published_at: now,
        updated_at: now,
      })
      .execute();
    const path = `/${locale}/blog/${slug}`;
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Puerto_Rico' }).format(now);
    const today = await db
      .selectFrom('site_audits')
      .selectAll()
      .where('day', '=', day)
      .executeTakeFirst();
    const pages = (today?.pages ?? { ok: true, value: { checked: 0, issues: [] } }) as {
      ok: boolean;
      value?: { checked: number; issues: { issue: string; urls: string[] }[] };
    };
    const value = pages.ok && pages.value !== undefined ? pages.value : { checked: 0, issues: [] };
    const others = value.issues.filter((i) => i.issue !== 'short_title');
    const short = value.issues.find((i) => i.issue === 'short_title')?.urls ?? [];
    const flagged = {
      ok: true,
      value: {
        checked: value.checked + 1,
        issues: [...others, { issue: 'short_title', urls: [...short, `http://localhost${path}`] }],
      },
    };
    await db
      .insertInto('site_audits')
      .values({
        day,
        fetched_at: now,
        sample: true,
        pages: JSON.stringify(flagged),
        speed: JSON.stringify(today?.speed ?? { ok: false, error: 'not_connected' }),
      })
      .onConflict((c) => c.column('day').doUpdateSet({ pages: JSON.stringify(flagged) }))
      .execute();
    return path;
  } finally {
    await db.destroy();
  }
}

/**
 * Test-only: an email in the founder's inbox, as the worker keeps it after reading it: with a
 * draft reply, or flagged (no draft) when `flagged`. Returns its subject.
 */
export async function inboxEmail(
  from: string,
  subject: string,
  options: {
    readonly flagged?: boolean;
    readonly locale?: 'en' | 'es';
    /** A flagged email's text; a student mention unless given. */
    readonly body?: string;
  } = {},
): Promise<string> {
  const db = createDatabase(databaseUrl);
  try {
    const spanish = options.locale === 'es';
    await db
      .insertInto('inbox_messages')
      .values({
        id: `e2e-inbox-${randomUUID()}`,
        provider_id: `e2e-${randomUUID()}`,
        from_email: from.toLowerCase(),
        from_name: 'Ana Ruiz',
        sender: 'lead',
        subject,
        body:
          options.flagged === true
            ? (options.body ?? 'Mi hija Sofía no puede entrar a su tarea.')
            : spanish
              ? '¿Cuánto cuesta el plan escolar para 12 maestros?'
              : 'How much is the school plan for 12 teachers?',
        message_id: `<${randomUUID()}@mail.school.test>`,
        received_at: new Date(),
        status: options.flagged === true ? 'flagged' : 'drafted',
        draft_language: options.flagged === true ? null : (options.locale ?? 'en'),
        draft_subject: options.flagged === true ? null : `Re: ${subject}`,
        draft_body:
          options.flagged === true
            ? null
            : spanish
              ? 'Hola, Ana:\n\nEl plan School cuesta $6 por maestro al mes.'
              : 'Hi Ana,\n\nThe School plan is $6 per teacher per month.',
      })
      .execute();
    return subject;
  } finally {
    await db.destroy();
  }
}

/**
 * Test-only: a school's quote request from the contact form that nobody answered for 4 days.
 * Returns its email, which the Leads page search finds.
 */
export async function waitingQuoteLead(stamp: string, locale: 'en' | 'es'): Promise<string> {
  const db = createDatabase(databaseUrl);
  try {
    const email = `quote-${stamp}@school.test`;
    await db
      .insertInto('leads')
      .values({
        id: `e2e-lead-${randomUUID()}`,
        name: 'Ana Ruiz',
        email,
        organization: `Colegio ${stamp}`,
        role: 'principal',
        phone: null,
        interest: 'school',
        source: 'contact',
        message: null,
        locale,
        page: null,
        score: 'high',
        status: 'new',
        received_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      })
      .execute();
    return email;
  } finally {
    await db.destroy();
  }
}

/**
 * Test-only: frees a school name that earlier runs against the shared test database took (the
 * /demo tour names its school the same every run), by adding each old school's id to its name.
 */
export async function freeSchoolName(name: string): Promise<void> {
  const { schoolNameKey } = await import('@thp/domain');
  const db = createDatabase(databaseUrl);
  try {
    const rows = await db
      .selectFrom('schools')
      .select(['id', 'name'])
      .where('name_key', '=', schoolNameKey(name))
      .execute();
    for (const row of rows) {
      const renamed = `${row.name} ${row.id}`;
      await db
        .updateTable('schools')
        .set({ name: renamed, name_key: schoolNameKey(renamed) })
        .where('id', '=', row.id)
        .execute();
    }
  } finally {
    await db.destroy();
  }
}

/** Test-only: writes these parts into every lesson of the course and says they are ready. */
export async function fillCourseLessons(
  courseId: string,
  parts: readonly LessonPart[],
): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    const rows = await db
      .selectFrom('course_lessons')
      .select(['id', 'content'])
      .where('course_id', '=', courseId)
      .execute();
    for (const row of rows) {
      await db
        .updateTable('course_lessons')
        .set({ content: JSON.stringify({ ...(row.content as object), parts }), ready: true })
        .where('id', '=', row.id)
        .execute();
    }
  } finally {
    await db.destroy();
  }
}

/**
 * Test-only: publishes the homeschool page's posts, or takes them down: a printable and an
 * article, in the languages given. Their English addresses are the ones the page looks for.
 */
export async function homeschoolPosts(
  posts: readonly {
    readonly kind: 'article' | 'resource';
    readonly slug: string;
    readonly category?: string;
    readonly author?: string;
  }[],
  versions: Readonly<Record<string, string>>,
): Promise<void> {
  const db = createDatabase(databaseUrl);
  try {
    const now = new Date();
    for (const { kind, slug, category = 'homeschooling', author = 'E2E' } of posts) {
      const id = `e2e-home-${slug.slice(0, 40)}`;
      await db.deleteFrom('blog_posts').where('id', '=', id).execute();
      if (Object.keys(versions).length === 0) continue;
      await db
        .insertInto('blog_posts')
        .values({
          id,
          kind,
          category,
          cover_key: null,
          author,
          created_at: now,
        })
        .execute();
      for (const [locale, title] of Object.entries(versions)) {
        await db
          .insertInto('blog_translations')
          .values({
            post_id: id,
            locale,
            slug: locale === 'en' ? slug : `${locale}-${slug}`,
            title: `${title} (${kind})`,
            description: `${title}.`,
            body: `${title}.`,
            cover_alt: '',
            status: 'published',
            published_at: now,
            updated_at: now,
          })
          .execute();
      }
    }
  } finally {
    await db.destroy();
  }
}
