import { z } from 'zod';
import { maxDrawingPoints, maxDrawingStrokes, maxOpenAnswerLength } from '@thp/domain';
import type { LessonView } from '@thp/application';

const slide = z.number().int().min(0).max(1000);
const participantId = z.string().min(1).max(200);

/** What a lesson screen may send. The first message must be `hello` with its ticket. */
export const lessonClientMessage = z.discriminatedUnion('type', [
  z.object({ type: z.literal('hello'), ticket: z.string().min(1).max(4096) }),
  z.object({ type: z.literal('start') }),
  z.object({ type: z.literal('go'), slide }),
  z.object({ type: z.literal('lock'), locked: z.boolean() }),
  z.object({ type: z.literal('results'), shown: z.boolean() }),
  z.object({ type: z.literal('names'), shown: z.boolean() }),
  z.object({ type: z.literal('end') }),
  z.object({ type: z.literal('remove'), participantId }),
  z.object({ type: z.literal('hide'), participantId, slide, hidden: z.boolean() }),
  z.object({
    type: z.literal('answer'),
    slide,
    choice: z.number().int().min(0).max(50).optional(),
    text: z
      .string()
      .max(maxOpenAnswerLength * 2)
      .optional(),
    strokes: z
      .array(z.array(z.number()).max(maxDrawingPoints * 2))
      .max(maxDrawingStrokes)
      .optional(),
    rating: z.number().int().min(0).max(10).optional(),
  }),
]);

export type LessonClientMessage = z.infer<typeof lessonClientMessage>;
export type LessonCommandMessage = Exclude<LessonClientMessage, { type: 'hello' }>;

/** What the server sends a lesson screen. `removed`: the teacher took the student out. */
export type LessonServerMessage =
  | { readonly type: 'view'; readonly view: LessonView }
  | { readonly type: 'error'; readonly code: string; readonly field?: string };

/** The message in a frame, or null for anything malformed. */
export function readLessonMessage(raw: string): LessonClientMessage | null {
  try {
    const parsed = lessonClientMessage.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
