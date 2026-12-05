import { sql, type Kysely } from 'kysely';

/**
 * Teachers who made their own account before sign-ups became leads join the leads once, as
 * sign-ups starting a trial. Invited staff (who own no subscription) and made-up visitors of the
 * Try-it school (addresses ending in .invalid) are left out.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    INSERT INTO leads (id, name, email, organization, role, phone, interest, source, message,
                       locale, page, score, status, received_at)
    SELECT 'signup-' || u.id, u.name, lower(u.email), NULL, 'teacher', NULL, 'trial', 'signup',
           NULL, u.language, NULL, 'medium', 'new', u.created_at
    FROM users u
    WHERE u.role = 'teacher'
      AND u.email NOT ILIKE '%.invalid'
      AND EXISTS (SELECT 1 FROM subscriptions s WHERE s.owner_id = u.id)
    ON CONFLICT (id) DO NOTHING`.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`DELETE FROM leads WHERE source = 'signup'`.execute(db);
}
