import { sql } from 'kysely';
import { Migrator } from 'kysely/migration';
import { afterAll, describe, expect, it } from 'vitest';
import { createLessonPlan, isSessionActive, type UserId } from '@thp/domain';
import { migrateDown, migrateToLatest } from '../../src/postgres/index.ts';
import { migrationProvider } from '../../src/postgres/migrations/index.ts';
import { PostgresLeadRepository } from '../../src/postgres/repositories/postgres-marketing-repositories.ts';
import { PostgresMicrosoftConnectionRepository } from '../../src/postgres/repositories/postgres-assignment-repositories.ts';
import { PostgresAuditLog } from '../../src/postgres/repositories/postgres-hardening.ts';
import { PostgresLessonPlanRepository } from '../../src/postgres/repositories/postgres-lesson-plan-repository.ts';
import { PostgresSessionRepository } from '../../src/postgres/repositories/postgres-session-repository.ts';
import { PostgresUserRepository } from '../../src/postgres/repositories/postgres-user-repository.ts';
import { connect, schoolA, truncateAll } from './test-db.ts';

const db = connect();
afterAll(() => db.destroy());

const tableNames = async (): Promise<string[]> => {
  const { rows } = await sql<{ table_name: string }>`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name NOT LIKE 'kysely_%'
    ORDER BY table_name`.execute(db);
  return rows.map((row) => row.table_name);
};

/** A user as stored before 0026, without the confirmation and suspension columns. */
const oldUser = (id: string, email: string, role: string) =>
  sql`INSERT INTO users (id, school_id, email, name, role, language, onboarding_status)
      VALUES (${id}, ${schoolA}, ${email}, 'Ana', ${role}, 'en', 'not_started')`.execute(db);

describe('migrations', () => {
  it('the test database is already at the latest schema, so nothing runs again', async () => {
    expect(await migrateToLatest(db)).toEqual({ ok: true, value: { applied: [] } });
  });

  it('creates every table', async () => {
    expect(await tableNames()).toEqual([
      'admission_settings',
      'ai_generations',
      'ai_spend',
      'announcements',
      'applications',
      'assignment_attachments',
      'assignment_versions',
      'assignments',
      'attendance_entries',
      'attendance_sessions',
      'audit_events',
      'bill_readings',
      'blocked_domains',
      'blog_plan',
      'blog_posts',
      'blog_translations',
      'business_briefs',
      'business_health_weeks',
      'calendar_feeds',
      'canva_connections',
      'chat_sessions',
      'chat_turns',
      'class_maps',
      'class_reviews',
      'class_taught_standards',
      'classes',
      'classroom_connections',
      'consent_answers',
      'consent_requests',
      'course_ai_uses',
      'course_attempts',
      'course_classes',
      'course_lessons',
      'courses',
      'curriculum_guides',
      'email_confirmations',
      'email_opt_outs',
      'family_cards',
      'family_messages',
      'fixed_costs',
      'follow_up_settings',
      'forms_exports',
      'game_homework',
      'game_plays',
      'game_versions',
      'games',
      'generation_sources',
      'grade_categories',
      'grades',
      'growth_goals',
      'health_reports',
      'impact_reports',
      'inbox_messages',
      'jobs',
      'lead_follow_ups',
      'leads',
      'learning_paths',
      'lesson_attempts',
      'lesson_participants',
      'lesson_plans',
      'lesson_responses',
      'lesson_sessions',
      'live_answers',
      'live_players',
      'live_sessions',
      'lti_courses',
      'lti_nonces',
      'lti_placements',
      'lti_platforms',
      'lti_student_links',
      'lti_user_links',
      'lunch_days',
      'lunch_menu_pdfs',
      'material_reviews',
      'microsoft_connections',
      'observations',
      'outreach_letters',
      'password_credentials',
      'password_tokens',
      'pilots',
      'plan_folders',
      'plan_templates',
      'portal_links',
      'prep_batches',
      'presentation_classes',
      'presentations',
      'progress_reports',
      'projects',
      'rate_limits',
      'record_views',
      'referral_codes',
      'referrals',
      'reflections',
      'report_card_comments',
      'returned_forms',
      'rubrics',
      'sample_schools',
      'school_deletion_requests',
      'school_deletions',
      'school_documents',
      'school_events',
      'school_standards',
      'schools',
      'semesters',
      'sent_mail',
      'seo_reports',
      'sessions',
      'shared_resource_reports',
      'shared_resources',
      'site_audits',
      'snippet_fix_runs',
      'snippet_fixes',
      'social_post_runs',
      'social_posts',
      'source_cache',
      'standards_schedules',
      'stored_files',
      'student_contacts',
      'student_insights',
      'student_links',
      'student_notes',
      'student_profiles',
      'students',
      'study_helper_settings',
      'study_helper_turns',
      'sub_packets',
      'submissions',
      'subscriptions',
      'support_plans',
      'tool_keys',
      'trial_reminders',
      'used_tickets',
      'users',
    ]);
  });

  it('rolls back completely and applies again', async () => {
    expect(await migrateDown(db)).toEqual({
      ok: true,
      value: {
        applied: [
          '0106_blog_homeschooling',
          '0105_blog_positioning',
          '0104_practice_pictures',
          '0103_courses',
          '0102_presentation_standards',
          '0101_standards_schedules',
          '0100_curriculum_maps',
          '0099_own_standards',
          '0098_school_standards',
          '0097_shared_supports',
          '0096_plan_supports',
          '0095_observations',
          '0094_preview_for_all',
          '0093_game_versions',
          '0092_assignment_versions',
          '0091_spoken_answers',
          '0090_impact_reports',
          '0089_shared_library',
          '0088_pilots',
          '0087_privacy_center',
          '0086_growth_coach',
          '0085_projects',
          '0084_study_helper',
          '0083_family_cards',
          '0082_skill_paths',
          '0081_student_profiles',
          '0080_support_plan_follow_up',
          '0079_support_plans',
          '0078_school_preview',
          '0077_game_homework',
          '0076_live_answer_types',
          '0075_live_teams',
          '0074_live_lessons',
          '0073_content_language',
          '0072_school_name_key',
          '0071_progress_reports',
          '0070_trial_ai_allowance',
          '0069_consent_rules',
          '0068_family_consents',
          '0067_health_reports',
          '0066_business_health',
          '0065_lead_arrivals',
          '0064_generation_sources',
          '0063_outreach_letters',
          '0062_social_posts',
          '0061_inbox',
          '0060_snippet_fixes',
          '0059_follow_ups',
          '0058_signup_leads',
          '0057_site_audits',
          '0056_seo_reports',
          '0055_blog_resources',
          '0054_blog_plan',
          '0053_blog',
          '0052_business_briefs',
          '0051_admission_welcome_es',
          '0050_student_contacts',
          '0049_application_enrollment',
          '0048_admissions',
          '0047_family_messages',
          '0046_school_documents',
          '0045_lunch_menus',
          '0044_school_news',
          '0043_sample_schools',
          '0042_assignment_standards',
          '0041_curriculum_guides',
          '0040_family_languages',
          '0039_school_features',
          '0038_school_deletions',
          '0037_referrals',
          '0036_used_tickets',
          '0035_sample_classes',
          '0034_job_progress',
          '0033_lti_grades',
          '0032_one_sign_in',
          '0031_approval_log',
          '0030_lti_rosters',
          '0029_lti',
          '0028_calendar_feeds',
          '0027_reconfirm_password_accounts',
          '0026_account_protections',
          '0025_microsoft_teams',
          '0024_microsoft_connections',
          '0023_canva_connections',
          '0022_rubrics',
          '0021_hardening',
          '0020_plan_format',
          '0019_marketing',
          '0018_admin',
          '0017_prep_batches',
          '0016_student_360',
          '0015_drop_google_quizzes',
          '0014_google_quizzes',
          '0013_forms_exports',
          '0012_portals',
          '0011_learning',
          '0010_live',
          '0009_games',
          '0008_assignments',
          '0007_assistant',
          '0006_lesson_planner',
          '0005_gradebook',
          '0004_attendance_details',
          '0003_classes',
          '0002_accounts',
          '0001_initial',
        ],
      },
    });
    expect(await tableNames()).toEqual([]);

    expect(await migrateToLatest(db)).toEqual({
      ok: true,
      value: {
        applied: [
          '0001_initial',
          '0002_accounts',
          '0003_classes',
          '0004_attendance_details',
          '0005_gradebook',
          '0006_lesson_planner',
          '0007_assistant',
          '0008_assignments',
          '0009_games',
          '0010_live',
          '0011_learning',
          '0012_portals',
          '0013_forms_exports',
          '0014_google_quizzes',
          '0015_drop_google_quizzes',
          '0016_student_360',
          '0017_prep_batches',
          '0018_admin',
          '0019_marketing',
          '0020_plan_format',
          '0021_hardening',
          '0022_rubrics',
          '0023_canva_connections',
          '0024_microsoft_connections',
          '0025_microsoft_teams',
          '0026_account_protections',
          '0027_reconfirm_password_accounts',
          '0028_calendar_feeds',
          '0029_lti',
          '0030_lti_rosters',
          '0031_approval_log',
          '0032_one_sign_in',
          '0033_lti_grades',
          '0034_job_progress',
          '0035_sample_classes',
          '0036_used_tickets',
          '0037_referrals',
          '0038_school_deletions',
          '0039_school_features',
          '0040_family_languages',
          '0041_curriculum_guides',
          '0042_assignment_standards',
          '0043_sample_schools',
          '0044_school_news',
          '0045_lunch_menus',
          '0046_school_documents',
          '0047_family_messages',
          '0048_admissions',
          '0049_application_enrollment',
          '0050_student_contacts',
          '0051_admission_welcome_es',
          '0052_business_briefs',
          '0053_blog',
          '0054_blog_plan',
          '0055_blog_resources',
          '0056_seo_reports',
          '0057_site_audits',
          '0058_signup_leads',
          '0059_follow_ups',
          '0060_snippet_fixes',
          '0061_inbox',
          '0062_social_posts',
          '0063_outreach_letters',
          '0064_generation_sources',
          '0065_lead_arrivals',
          '0066_business_health',
          '0067_health_reports',
          '0068_family_consents',
          '0069_consent_rules',
          '0070_trial_ai_allowance',
          '0071_progress_reports',
          '0072_school_name_key',
          '0073_content_language',
          '0074_live_lessons',
          '0075_live_teams',
          '0076_live_answer_types',
          '0077_game_homework',
          '0078_school_preview',
          '0079_support_plans',
          '0080_support_plan_follow_up',
          '0081_student_profiles',
          '0082_skill_paths',
          '0083_family_cards',
          '0084_study_helper',
          '0085_projects',
          '0086_growth_coach',
          '0087_privacy_center',
          '0088_pilots',
          '0089_shared_library',
          '0090_impact_reports',
          '0091_spoken_answers',
          '0092_assignment_versions',
          '0093_game_versions',
          '0094_preview_for_all',
          '0095_observations',
          '0096_plan_supports',
          '0097_shared_supports',
          '0098_school_standards',
          '0099_own_standards',
          '0100_curriculum_maps',
          '0101_standards_schedules',
          '0102_presentation_standards',
          '0103_courses',
          '0104_practice_pictures',
          '0105_blog_positioning',
          '0106_blog_homeschooling',
        ],
      },
    });
    expect(await tableNames()).toHaveLength(133);
  });

  it('allows Religion and Health material and a school’s own list after 0099, and undoes both', async () => {
    const migrator = new Migrator({ db, provider: migrationProvider });
    await truncateAll(db);
    await sql`INSERT INTO schools (id, name, standards_list) VALUES (${schoolA}, 'Lincoln', 'own')`.execute(
      db,
    );
    await sql`INSERT INTO school_standards (school_id, name, standards, confirmed_by, confirmed_at)
      VALUES (${schoolA}, 'Religion', '[]', 'u-1', now())`.execute(db);

    expect((await migrator.migrateTo('0098_school_standards')).error).toBeUndefined();
    const row = await sql<{
      standards_list: string;
    }>`SELECT standards_list FROM schools WHERE id = ${schoolA}`.execute(db);
    expect(row.rows[0]?.standards_list).toBe('common_core');
    expect(await tableNames()).not.toContain('school_standards');

    expect((await migrator.migrateToLatest()).error).toBeUndefined();
    const rule = await sql<{
      rule: string;
    }>`SELECT pg_get_constraintdef(oid) AS rule FROM pg_constraint
      WHERE conname = 'ai_generations_subject_check'`.execute(db);
    expect(rule.rows[0]?.rule).toContain('religion');
    await sql`DELETE FROM schools WHERE id = ${schoolA}`.execute(db);
  });

  it('starts every school on Common Core after 0098', async () => {
    await migrateDown(db);
    await migrateToLatest(db);
    await sql`INSERT INTO schools (id, name) VALUES (${schoolA}, 'Lincoln')`.execute(db);
    const row = await sql<{
      standards_list: string;
    }>`SELECT standards_list FROM schools WHERE id = ${schoolA}`.execute(db);
    expect(row.rows[0]?.standards_list).toBe('common_core');
    await sql`DELETE FROM schools WHERE id = ${schoolA}`.execute(db);
  });

  it('keeps spoken answers off for every school after 0091', async () => {
    await migrateDown(db);
    await migrateToLatest(db);
    await sql`INSERT INTO schools (id, name) VALUES (${schoolA}, 'Lincoln')`.execute(db);
    const row = await sql<{
      spoken_answers_enabled: boolean;
    }>`SELECT spoken_answers_enabled FROM schools WHERE id = ${schoolA}`.execute(db);
    expect(row.rows[0]?.spoken_answers_enabled).toBe(false);
    await sql`DELETE FROM schools WHERE id = ${schoolA}`.execute(db);
  });

  it('lets a user be a principal after 0087, and turns principals back into teachers on rollback', async () => {
    const migrator = new Migrator({ db, provider: migrationProvider });
    await truncateAll(db);
    expect((await migrator.migrateTo('0086_growth_coach')).error).toBeUndefined();
    await sql`INSERT INTO schools (id, name) VALUES (${schoolA}, 'My School')`.execute(db);

    expect((await migrateToLatest(db)).ok).toBe(true);
    await sql`INSERT INTO users (id, school_id, email, name, role, language, onboarding_status)
              VALUES ('p1', ${schoolA}, 'p1@school.edu', 'Pat', 'principal', 'en', 'not_started')`.execute(
      db,
    );
    const user = await new PostgresUserRepository(db).findById(schoolA, 'p1' as UserId);
    expect(user?.role).toBe('principal');

    expect((await migrator.migrateTo('0086_growth_coach')).error).toBeUndefined();
    const { rows } = await sql<{ role: string }>`SELECT role FROM users WHERE id = 'p1'`.execute(
      db,
    );
    expect(rows).toEqual([{ role: 'teacher' }]);
    expect((await migrateToLatest(db)).ok).toBe(true);
  });

  it('adds teachers who signed up before 0058 to the leads, once, without made-up visitors', async () => {
    const migrator = new Migrator({ db, provider: migrationProvider });
    await truncateAll(db);
    expect((await migrator.migrateTo('0057_site_audits')).error).toBeUndefined();
    await sql`INSERT INTO schools (id, name) VALUES (${schoolA}, 'My School')`.execute(db);
    await oldUser('owner', 'mia@longview.org', 'teacher');
    await oldUser('invited', 'invited@longview.org', 'teacher');
    await oldUser('visitor', 'teacher-x@sample.invalid', 'teacher');
    await sql`UPDATE users SET name = 'Mia Homan', language = 'es', created_at = '2026-12-04T17:00:00Z'
              WHERE id = 'owner'`.execute(db);
    const owns = (id: string, userId: string) =>
      sql`INSERT INTO subscriptions (id, school_id, owner_id, plan_id, quantity, status, trial_ends_at)
          VALUES (${id}, ${schoolA}, ${userId}, 'individual_monthly', 1, 'trialing', now())`.execute(
        db,
      );
    await owns('sub-owner', 'owner');
    await owns('sub-visitor', 'visitor');

    expect((await migrateToLatest(db)).ok).toBe(true);
    const leads = await new PostgresLeadRepository(db).search({ limit: 10 });
    expect(leads).toEqual([
      {
        id: 'signup-owner',
        name: 'Mia Homan',
        email: 'mia@longview.org',
        organization: null,
        role: 'teacher',
        phone: null,
        interest: 'trial',
        source: 'signup',
        message: null,
        locale: 'es',
        page: null,
        score: 'medium',
        status: 'new',
        createdAt: new Date('2026-12-04T17:00:00Z'),
        arrival: null,
      },
    ]);
    await truncateAll(db);
  });

  it('turns plans saved before step 8 into valid plans of their kind', async () => {
    const migrator = new Migrator({ db, provider: migrationProvider });
    await truncateAll(db);
    expect((await migrator.migrateTo('0005_gradebook')).error).toBeUndefined();
    // A school as stored at 0005, before later columns (such as plan_format) existed.
    await sql`INSERT INTO schools (id, name) VALUES (${schoolA}, 'Lincoln')`.execute(db);
    await oldUser('teacher-1', 'teacher-1@school.edu', 'teacher');
    const old = (id: string, kind: string, title: string | null) =>
      sql`INSERT INTO lesson_plans (id, school_id, teacher_id, kind, title, week_start, days, standards)
          VALUES (${id}, ${schoolA}, 'teacher-1', ${kind}, ${title}, '2026-09-07', '[]', '["X"]')`.execute(
        db,
      );
    await old('old-weekly', 'weekly', null);
    await old('old-ce', 'conversational_english', 'Café');

    expect((await migrateToLatest(db)).ok).toBe(true);
    const plans = await new PostgresLessonPlanRepository(db).listByTeacher(
      schoolA,
      'teacher-1' as UserId,
    );
    expect(plans.map((plan) => plan.body.kind).sort()).toEqual([
      'conversational_english',
      'weekly',
    ]);
    for (const plan of plans) {
      expect(createLessonPlan({ ...plan, body: plan.body }).ok, plan.id).toBe(true);
    }
    await truncateAll(db);
  });

  it('keeps Microsoft connections made before Teams as OneDrive only', async () => {
    const migrator = new Migrator({ db, provider: migrationProvider });
    await truncateAll(db);
    expect((await migrator.migrateTo('0024_microsoft_connections')).error).toBeUndefined();
    await sql`INSERT INTO schools (id, name) VALUES (${schoolA}, 'Lincoln')`.execute(db);
    await oldUser('teacher-1', 'teacher-1@school.edu', 'teacher');
    await sql`INSERT INTO microsoft_connections (teacher_id, school_id, encrypted_refresh_token, connected_at)
        VALUES ('teacher-1', ${schoolA}, 'sealed', now())`.execute(db);

    expect((await migrateToLatest(db)).ok).toBe(true);
    const connection = await new PostgresMicrosoftConnectionRepository(db).find(
      schoolA,
      'teacher-1' as UserId,
    );
    expect(connection).toMatchObject({ encryptedRefreshToken: 'sealed', teams: false });
    await truncateAll(db);
  });

  it('leaves existing accounts unconfirmed, except super admins and accounts without a password', async () => {
    const migrator = new Migrator({ db, provider: migrationProvider });
    await truncateAll(db);
    expect((await migrator.migrateTo('0025_microsoft_teams')).error).toBeUndefined();
    await sql`INSERT INTO schools (id, name) VALUES (${schoolA}, 'Lincoln')`.execute(db);
    await oldUser('with-password', 'pw@school.edu', 'teacher');
    await oldUser('google-only', 'g@school.edu', 'teacher');
    await oldUser('root', 'root@school.edu', 'super_admin');
    for (const id of ['with-password', 'root']) {
      await sql`INSERT INTO password_credentials (user_id, password_hash) VALUES (${id}, 'hash')`.execute(
        db,
      );
    }

    expect((await migrateToLatest(db)).ok).toBe(true);
    const users = new PostgresUserRepository(db);
    const read = (id: string) => users.findById(schoolA, id as UserId);
    expect((await read('with-password'))?.emailConfirmedAt).toBeNull();
    expect((await read('google-only'))?.emailConfirmedAt).toBeInstanceOf(Date);
    expect((await read('root'))?.emailConfirmedAt).toBeInstanceOf(Date);
    expect((await read('with-password'))?.suspendedAt).toBeNull();
    await truncateAll(db);
  });

  it('asks password accounts that 0026 confirmed by mistake to confirm again', async () => {
    const migrator = new Migrator({ db, provider: migrationProvider });
    await truncateAll(db);
    expect((await migrator.migrateTo('0025_microsoft_teams')).error).toBeUndefined();
    await sql`INSERT INTO schools (id, name) VALUES (${schoolA}, 'Lincoln')`.execute(db);
    await oldUser('with-password', 'pw@school.edu', 'teacher');
    await oldUser('google-only', 'g@school.edu', 'teacher');
    await oldUser('root', 'root@school.edu', 'super_admin');
    expect((await migrator.migrateTo('0026_account_protections')).error).toBeUndefined();
    // 0026 confirmed all three; two of them have a password.
    for (const id of ['with-password', 'root']) {
      await sql`INSERT INTO password_credentials (user_id, password_hash) VALUES (${id}, 'hash')`.execute(
        db,
      );
    }
    // A teacher who confirmed by email after 0026 stays confirmed.
    await oldUser('confirmed-later', 'later@school.edu', 'teacher');
    await sql`UPDATE users SET email_confirmed_at = now() + interval '1 minute'
              WHERE id = 'confirmed-later'`.execute(db);
    await sql`INSERT INTO password_credentials (user_id, password_hash)
              VALUES ('confirmed-later', 'hash')`.execute(db);

    expect((await migrateToLatest(db)).ok).toBe(true);
    const users = new PostgresUserRepository(db);
    const read = (id: string) => users.findById(schoolA, id as UserId);
    expect((await read('with-password'))?.emailConfirmedAt).toBeNull();
    expect((await read('google-only'))?.emailConfirmedAt).toBeInstanceOf(Date);
    expect((await read('root'))?.emailConfirmedAt).toBeInstanceOf(Date);
    expect((await read('confirmed-later'))?.emailConfirmedAt).toBeInstanceOf(Date);
    await truncateAll(db);
  });

  it('keeps activity logged before the approval log, with no review, count or class', async () => {
    const migrator = new Migrator({ db, provider: migrationProvider });
    await truncateAll(db);
    expect((await migrator.migrateTo('0030_lti_rosters')).error).toBeUndefined();
    await sql`INSERT INTO schools (id, name) VALUES (${schoolA}, 'Lincoln')`.execute(db);
    await sql`INSERT INTO audit_events (id, school_id, actor_id, action, target_id, at)
        VALUES ('old', ${schoolA}, 'teacher-1', 'grades_saved', 'a1', now())`.execute(db);

    expect((await migrateToLatest(db)).ok).toBe(true);
    const [event] = await new PostgresAuditLog(db).listForSchool(schoolA, 10);
    expect(event).toMatchObject({ id: 'old', review: null, count: null, classId: null });
    await truncateAll(db);
  });

  it('keeps sessions started before one sign-in signed in, counted as seen at the upgrade', async () => {
    const migrator = new Migrator({ db, provider: migrationProvider });
    await truncateAll(db);
    expect((await migrator.migrateTo('0031_approval_log')).error).toBeUndefined();
    await sql`INSERT INTO schools (id, name) VALUES (${schoolA}, 'Lincoln')`.execute(db);
    await oldUser('teacher-1', 'teacher-1@school.edu', 'teacher');
    const created = new Date('2026-11-01T08:00:00.000Z');
    const expires = new Date('2026-12-01T08:00:00.000Z');
    await sql`INSERT INTO sessions (token_hash, user_id, school_id, created_at, expires_at)
        VALUES ('old-hash', 'teacher-1', ${schoolA}, ${created}, ${expires})`.execute(db);

    const before = new Date();
    expect((await migrateToLatest(db)).ok).toBe(true);
    const session = await new PostgresSessionRepository(db).findByTokenHash('old-hash');
    // A teacher at work during the upgrade gets the warning, not a silent sign-out.
    expect(session?.lastSeenAt.getTime()).toBeGreaterThanOrEqual(before.getTime() - 1000);
    expect(session).toMatchObject({
      device: null,
      endedAt: null,
      endedReason: null,
    });
    expect(session && isSessionActive(session, new Date('2026-11-14T08:00:00.000Z'))).toBe(true);
    await truncateAll(db);
  });
});
