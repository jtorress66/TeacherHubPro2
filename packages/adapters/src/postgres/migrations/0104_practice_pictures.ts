import { sql, type Kysely } from 'kysely';

interface Figure {
  readonly kind: string;
  readonly fileId?: string;
  readonly madeBy?: string;
}

interface Picture {
  readonly alt: string;
  readonly figure: Figure;
}

interface Content {
  readonly parts: readonly { readonly picture?: Picture }[];
  readonly checks: readonly { readonly picture?: Picture | null }[];
}

interface Tables {
  course_lessons: { id: string; content: unknown };
  stored_files: { key: string; content_type: string };
  course_ai_uses: { kind: string };
}

/** Longest scene a picture still to be made may hold. */
const maxScene = 400;

/**
 * Courses' first day on the live site drew the practice landscape in place of real illustrations,
 * because no picture service was set up yet. Those pictures become ones still to be made, with
 * their description as the scene to draw; their files go, and what was counted is given back.
 * The stand-in is the only thing that ever saved an AI picture as PNG: real ones are JPEG.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  const tables = db as unknown as Kysely<Tables>;
  const files = await tables
    .selectFrom('stored_files')
    .select('key')
    .where('key', 'like', 'course-pictures/%')
    .where('content_type', '=', 'image/png')
    .execute();
  const pngs = new Map(files.map(({ key }) => [key.split('/').at(-1) ?? '', key]));
  const practice = new Set<string>();
  const repaired = <P extends { readonly picture?: Picture | null }>(holder: P): P => {
    const { picture } = holder;
    const file = picture?.figure.fileId ?? '';
    if (picture?.figure.madeBy !== 'ai' || !pngs.has(file)) return holder;
    practice.add(pngs.get(file) ?? '');
    const figure = { kind: 'wanted', scene: picture.alt.slice(0, maxScene) };
    return { ...holder, picture: { ...picture, figure } };
  };
  if (pngs.size > 0) {
    const lessons = await tables.selectFrom('course_lessons').select(['id', 'content']).execute();
    for (const { id, content } of lessons) {
      const before = practice.size;
      const { parts, checks, ...rest } = content as Content;
      const next = { ...rest, parts: parts.map(repaired), checks: checks.map(repaired) };
      if (practice.size === before) continue;
      await tables
        .updateTable('course_lessons')
        .set({ content: JSON.stringify(next) })
        .where('id', '=', id)
        .execute();
    }
    for (const key of practice) {
      await tables.deleteFrom('stored_files').where('key', '=', key).execute();
    }
  }
  // The count did not say which pictures were real, so every teacher starts the month again.
  await tables.deleteFrom('course_ai_uses').where('kind', '=', 'picture').execute();
}

/** The practice pictures are not worth bringing back. */
export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`select 1`.execute(db);
}
