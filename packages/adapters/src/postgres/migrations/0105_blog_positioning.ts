import { sql, type Kysely } from 'kysely';

/**
 * The published posts and free resources that call TeacherHubPro "an AI workspace" say what the
 * website says now. Only these phrases change, wherever they appear; everything else in a post,
 * its address and its dates stay as they are. The longer phrases come first.
 */
const phrases: readonly (readonly [old: string, now: string])[] = [
  [
    'an AI workspace built for teachers, schools and homeschool families',
    'the intelligent education operating system for teachers, schools and homeschool families',
  ],
  [
    'an AI workspace for teachers, schools and homeschool families',
    'the intelligent education operating system for teachers, schools and homeschool families',
  ],
  [
    'an AI workspace for teachers that includes',
    'an intelligent education operating system for teachers that includes',
  ],
  [
    'de un espacio de trabajo con IA pensado para docentes',
    'del sistema operativo educativo inteligente pensado para docentes',
  ],
  [
    'un espacio de trabajo con IA para docentes que incluye',
    'un sistema operativo educativo inteligente para docentes que incluye',
  ],
  [
    'un espacio de trabajo con IA para docentes,',
    'el sistema operativo educativo inteligente para docentes,',
  ],
];

export async function up(db: Kysely<unknown>): Promise<void> {
  for (const [old, now] of phrases) {
    await sql`
      update blog_translations
      set body = replace(body, ${old}, ${now}),
          description = replace(description, ${old}, ${now})
      where strpos(body, ${old}) > 0 or strpos(description, ${old}) > 0
    `.execute(db);
  }
}

/** The old words are not worth bringing back. */
export async function down(): Promise<void> {
  // Nothing to undo: the table itself did not change.
}
