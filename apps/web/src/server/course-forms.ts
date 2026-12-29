import { z } from 'zod';
import type { CourseLessonId, CourseRequestInput, CourseUnitId, LessonContent } from '@thp/domain';
import type { OutlineRequest } from '@thp/application';

// What the course pages send, read into what the use cases take. The domain checks every rule;
// here only the shape and a generous size are, so nothing odd gets that far.

const text = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === 'string' ? value.trim() : '';
};

const count = (data: FormData, key: string): number | undefined => {
  const value = text(data, key);
  return value === '' ? undefined : Number(value);
};

/** The form that starts a course, for the AI's outline or the teacher's own. */
export function parseCourseRequest(data: FormData): CourseRequestInput {
  const units = count(data, 'units');
  const lessonsPerUnit = count(data, 'lessonsPerUnit');
  return {
    title: text(data, 'title'),
    subject: text(data, 'subject'),
    grade: text(data, 'grade'),
    language: text(data, 'language'),
    standardsList: text(data, 'standardsList'),
    standardsCourse: text(data, 'standardsCourse') || null,
    notes: text(data, 'notes') || null,
    ...(units === undefined ? {} : { units }),
    ...(lessonsPerUnit === undefined ? {} : { lessonsPerUnit }),
  };
}

/** One button or short form of the outline; null for anything else. */
export function parseOutlineChange(data: FormData): OutlineRequest | null {
  const kind = text(data, 'change');
  const title = text(data, 'title');
  const unitId = text(data, 'unitId') as CourseUnitId;
  const lessonId = text(data, 'lessonId') as CourseLessonId;
  const to = text(data, 'to') === 'up' ? 'up' : 'down';
  switch (kind) {
    case 'add_unit':
      return { kind, title };
    case 'rename_unit':
      return { kind, unitId, title };
    case 'move_unit':
      return { kind, unitId, to };
    case 'delete_unit':
      return { kind, unitId };
    case 'add_lesson':
      return { kind, unitId, title };
    case 'move_lesson':
      return { kind, lessonId, to };
    case 'delete_lesson':
      return { kind, lessonId };
    default:
      return null;
  }
}

const id = z.string().min(1).max(100);
const words = z.string().max(5000);

const figure = z.discriminatedUnion('kind', [
  // The domain reads a diagram from anything and refuses what would draw wrong.
  z.object({ kind: z.literal('diagram'), diagram: z.unknown() }),
  z.object({ kind: z.literal('image'), fileId: id, madeBy: z.enum(['teacher', 'ai']) }),
  z.object({ kind: z.literal('wanted'), scene: words }),
]);

const picture = z.object({
  id,
  figure,
  alt: words,
  caption: words.nullable(),
  credit: words.nullable(),
});

const lessonContent = z.object({
  title: words,
  objective: words.nullable(),
  minutes: z.number(),
  standards: z.array(z.string().max(100)).max(100),
  parts: z
    .array(
      z.discriminatedUnion('kind', [
        z.object({ id, kind: z.literal('text'), text: words }),
        z.object({ id, kind: z.literal('picture'), picture }),
      ]),
    )
    .max(50),
  items: z.array(z.object({ kind: z.enum(['presentation', 'assignment', 'game']), id })).max(50),
  checks: z
    .array(
      z.object({
        prompt: words,
        options: z.array(words).max(10),
        answer: z.number().int(),
        picture: picture.nullable(),
      }),
    )
    .max(30),
});

/** A lesson as the editor sends it, or null when it is not one. */
export function parseLessonContent(input: unknown): LessonContent | null {
  const parsed = lessonContent.safeParse(input);
  return parsed.success ? (parsed.data as unknown as LessonContent) : null;
}

/** Where a refused lesson's mistake is: a part, a question, or a box of its own. */
export type LessonErrorPlace =
  | { readonly kind: 'part' | 'question'; readonly index: number }
  | { readonly kind: 'field'; readonly field: string };

/** "parts.2.alt" is in the third part, "checks.0.options" in the first question. */
export function lessonErrorPlace(field: string): LessonErrorPlace {
  const found = /^(parts|checks)\.(\d+)/u.exec(field);
  if (found === null) return { kind: 'field', field };
  return { kind: found[1] === 'parts' ? 'part' : 'question', index: Number(found[2]) };
}
