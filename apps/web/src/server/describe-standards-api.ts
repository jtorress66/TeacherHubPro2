import { z } from 'zod';
import { maxTypedCodeLength, type StandardsBook } from '@thp/domain';
import { describeCodes } from './plan-standards-options.ts';

/** More codes than one week's boxes can hold. */
const maxCodes = 200;

const query = z.object({
  codes: z
    .string()
    .transform((text) => text.split(','))
    .pipe(z.array(z.string().min(1).max(maxTypedCodeLength)).max(maxCodes)),
});

/** The official description of each code in a plan's boxes; a code of the teacher's own has none. */
export function describedCodes(
  params: URLSearchParams,
  book: StandardsBook,
):
  | { readonly status: 200; readonly described: Readonly<Record<string, string>> }
  | { readonly status: 400 } {
  const parsed = query.safeParse(Object.fromEntries(params));
  return parsed.success
    ? { status: 200, described: describeCodes(parsed.data.codes, book) }
    : { status: 400 };
}
