import { z } from 'zod';
import {
  assistantSubjects,
  isGradeLevel,
  type AssistantSubject,
  type StandardDomain,
  type StandardsBook,
} from '@thp/domain';

export interface OwnCode {
  readonly code: string;
  readonly description: string;
  readonly domain: StandardDomain;
}

const isSubject = (value: string): value is AssistantSubject =>
  (assistantSubjects as readonly string[]).includes(value);

const query = z.object({
  subject: z.string().refine(isSubject),
  grade: z.string().refine(isGradeLevel),
});

/** The school's own codes for the plan editor's picker; none for a school without a list. */
export function ownCodesFor(
  book: StandardsBook,
  params: URLSearchParams,
): { readonly status: 200; readonly codes: readonly OwnCode[] } | { readonly status: 400 } {
  const parsed = query.safeParse(Object.fromEntries(params));
  if (!parsed.success) return { status: 400 };
  const found = book.lists.own?.codesFor(parsed.data.subject, parsed.data.grade) ?? [];
  return {
    status: 200,
    codes: found.map(({ code, description, domain }) => ({
      code,
      description,
      domain: domain ?? 'other',
    })),
  };
}
